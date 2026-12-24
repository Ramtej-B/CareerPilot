from __future__ import annotations

import json
import logging
import re
import secrets
import threading
import time
import uuid
from collections import defaultdict, deque
from pathlib import Path
from typing import Any

from flask import Flask, Response, g, jsonify, request, send_from_directory, session
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from pydantic import ValidationError
from werkzeug.middleware.proxy_fix import ProxyFix

from agents import (
    GroqClient,
    build_adaptation_graph,
    build_career_generation_graph,
    run_career_mentor_turn,
)
from config import (
    APP_AUTH_ENABLED,
    APP_AUTH_PASSWORD,
    APP_AUTH_USER,
    CORS_ORIGINS,
    EMBEDDING_MODEL_NAME,
    FLASK_SECRET_KEY,
    FRONTEND_DIST_DIR,
    GROQ_API_KEY,
    GROQ_FAST_MODEL,
    GROQ_REASONING_MODEL,
    RATE_LIMIT_EXPENSIVE_PER_MIN,
    RATE_LIMIT_GENERAL_PER_MIN,
    TOKEN_EXPIRES_SECONDS,
)
from db import CareerDatabase
from rag import DualVectorRAGPipeline
from schemas.career import AssessmentItem, CareerRoadmapPayload, UniversalCareerInput

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__, static_folder=None)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
app.config["SECRET_KEY"] = FLASK_SECRET_KEY
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
CORS(
    app,
    origins=CORS_ORIGINS,
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"],
)

_TOKEN_SERIALIZER = URLSafeTimedSerializer(FLASK_SECRET_KEY, salt="careerpilot-auth")
_USERNAME_RE = re.compile(r"^[A-Za-z0-9_.-]{3,64}$")
_PUBLIC_API_PATHS = {
    "/api/health",
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/logout",
}

_SENSITIVE_PATH_PARTS = (".env", ".git", ".venv", "__pycache__", "careerpilot.db", "chromadb", "faiss_index")
_SENSITIVE_EXTENSIONS = (".py", ".pyc", ".db", ".sqlite", ".sqlite3", ".env", ".log", ".bak")
_EXPENSIVE_SUFFIXES = (
    "/api/generate-plan",
    "/assessments/generate",
    "/adapt",
    "/mentor",
    "/api/rag/ingest",
)


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter keyed by client IP and bucket."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)

    def check(self, key: str, bucket: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._hits[(key, bucket)]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(window_seconds - (now - q[0])))
                return False, retry_after
            q.append(now)
            return True, 0


rate_limiter = SlidingWindowRateLimiter()


def _get_client_ip() -> str:
    cf_ip = request.headers.get("CF-Connecting-IP", "").strip()
    if cf_ip:
        return cf_ip
    xff = request.headers.get("X-Forwarded-For", "").strip()
    if xff:
        return xff.split(",")[0].strip()
    return request.remote_addr or "unknown"


def _get_owner_id() -> str:
    user = getattr(g, "current_user", None)
    if user and user.get("id"):
        return str(user["id"])
    cid = session.get("client_id")
    if not cid:
        cid = uuid.uuid4().hex
        session["client_id"] = cid
    return str(cid)


def _issue_auth_token(user: dict[str, Any]) -> str:
    return _TOKEN_SERIALIZER.dumps({"uid": user["id"], "username": user["username"]})


def _authenticate_request() -> tuple[dict[str, Any] | None, tuple[str, str] | None]:
    auth_header = request.headers.get("Authorization", "").strip()
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if not token:
            return None, ("auth_required", "Authentication token is missing.")
        try:
            payload = _TOKEN_SERIALIZER.loads(token, max_age=TOKEN_EXPIRES_SECONDS)
        except SignatureExpired:
            return None, ("token_expired", "Session expired. Please sign in again.")
        except BadSignature:
            return None, ("invalid_token", "Invalid authentication token. Please sign in again.")
        user = db.get_user_by_id(str(payload.get("uid", "")))
        if not user:
            return None, ("invalid_token", "User account no longer exists. Please sign in again.")
        return user, None

    basic = request.authorization
    if basic and basic.username and basic.password is not None:
        user = db.verify_user_credentials(basic.username, basic.password)
        if user:
            return user, None
        if (
            APP_AUTH_PASSWORD
            and secrets.compare_digest(basic.username, APP_AUTH_USER)
            and secrets.compare_digest(basic.password, APP_AUTH_PASSWORD)
        ):
            seeded = db.ensure_seed_user(APP_AUTH_USER, APP_AUTH_PASSWORD)
            if seeded:
                return seeded, None
        return None, ("invalid_credentials", "Invalid username or password.")

    return None, ("auth_required", "Authentication required. Please sign in to continue.")


def _is_sensitive_path(path: str) -> bool:
    lowered = path.lower().replace("\\", "/")
    if ".." in lowered:
        return True
    segments = [seg for seg in lowered.split("/") if seg]
    if any(seg in _SENSITIVE_PATH_PARTS or seg.startswith(".") for seg in segments):
        return True
    return any(lowered.endswith(ext) for ext in _SENSITIVE_EXTENSIONS)


@app.before_request
def security_and_isolation_guard():
    if _is_sensitive_path(request.path):
        return jsonify({"status": "error", "error": "Not found."}), 404

    if request.method == "OPTIONS":
        return None

    g.current_user = None
    is_api_route = request.path.startswith("/api/")

    if is_api_route and request.path not in _PUBLIC_API_PATHS:
        auth_enforced = APP_AUTH_ENABLED and (
            not app.config.get("TESTING") or app.config.get("ENFORCE_AUTH_IN_TESTS")
        )
        user, err = _authenticate_request()
        if user:
            g.current_user = user
        elif auth_enforced:
            code, message = err or ("auth_required", "Authentication required.")
            return (
                jsonify({"status": "error", "error_code": code, "error": message}),
                401,
            )
        else:
            _get_owner_id()

    if is_api_route:
        enforce_rl = (not app.config.get("TESTING")) or app.config.get("ENABLE_RATE_LIMIT_IN_TESTS")
        if enforce_rl:
            ip = _get_client_ip()
            is_expensive = request.method == "POST" and any(
                request.path.endswith(suffix) for suffix in _EXPENSIVE_SUFFIXES
            )
            bucket = "expensive" if is_expensive else "general"
            limit = RATE_LIMIT_EXPENSIVE_PER_MIN if is_expensive else RATE_LIMIT_GENERAL_PER_MIN
            allowed, retry_after = rate_limiter.check(ip, bucket, limit)
            if not allowed:
                return (
                    jsonify(
                        {
                            "status": "error",
                            "error_code": "rate_limit_exceeded",
                            "error": "Rate limit exceeded. Please wait before retrying.",
                            "retry_after_seconds": retry_after,
                        }
                    ),
                    429,
                    {"Retry-After": str(retry_after)},
                )

db = CareerDatabase()
if APP_AUTH_USER and APP_AUTH_PASSWORD:
    db.ensure_seed_user(APP_AUTH_USER, APP_AUTH_PASSWORD)
rag_pipeline = DualVectorRAGPipeline(db=db)
adaptation_graph = build_adaptation_graph()

_llm_client: GroqClient | None = None
_career_graph = None


def get_llm() -> GroqClient:
    global _llm_client
    if _llm_client is None:
        _llm_client = GroqClient()
    return _llm_client


def get_career_graph():
    global _career_graph
    if _career_graph is None:
        _career_graph = build_career_generation_graph(get_llm(), rag_pipeline)
    return _career_graph


@app.route("/", methods=["GET"])
def home():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return send_from_directory(FRONTEND_DIST_DIR, "index.html")
    return jsonify(
        {
            "project": "CareerPilot",
            "message": "CareerPilot Universal AI Career Roadmap API is running",
            "status": "success",
        }
    )


@app.route("/<path:path>", methods=["GET"])
def serve_spa(path: str):
    if path.startswith("api/") or path == "api":
        return jsonify({"status": "error", "error": "API endpoint not found."}), 404
    if _is_sensitive_path(path):
        return jsonify({"status": "error", "error": "Not found."}), 404

    dist_root = FRONTEND_DIST_DIR.resolve()
    candidate = (dist_root / path).resolve()
    if candidate.is_relative_to(dist_root) and candidate.is_file():
        rel_path = candidate.relative_to(dist_root).as_posix()
        return send_from_directory(FRONTEND_DIST_DIR, rel_path)

    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return send_from_directory(FRONTEND_DIST_DIR, "index.html")
    return jsonify({"status": "error", "error": "Frontend build not found."}), 404


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "healthy",
            "models": {
                "reasoning": GROQ_REASONING_MODEL,
                "fast": GROQ_FAST_MODEL,
            },
            "embedding_model": EMBEDDING_MODEL_NAME,
            "database": "sqlite3",
            "rag_engines": ["chromadb", "faiss"],
            "groq_configured": bool(GROQ_API_KEY),
        }
    )


@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    body = request.get_json(silent=True) or {}
    username = str(body.get("username", "")).strip()
    password = str(body.get("password", ""))
    if not _USERNAME_RE.match(username):
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Username must be 3-64 characters using letters, numbers, '.', '_' or '-'.",
                }
            ),
            400,
        )
    if len(password) < 6:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Password must be at least 6 characters long.",
                }
            ),
            400,
        )
    try:
        user = db.create_user(username, password)
    except ValueError as exc:
        return jsonify({"status": "error", "error": str(exc)}), 409

    token = _issue_auth_token(user)
    return (
        jsonify(
            {
                "status": "success",
                "token": token,
                "expires_in": TOKEN_EXPIRES_SECONDS,
                "user": {"id": user["id"], "username": user["username"]},
            }
        ),
        201,
    )


@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    body = request.get_json(silent=True) or {}
    username = str(body.get("username", "")).strip()
    password = str(body.get("password", ""))
    if not username or not password:
        return jsonify({"status": "error", "error": "Username and password are required."}), 400

    user = db.verify_user_credentials(username, password)
    if not user and (
        APP_AUTH_PASSWORD
        and secrets.compare_digest(username, APP_AUTH_USER)
        and secrets.compare_digest(password, APP_AUTH_PASSWORD)
    ):
        user = db.ensure_seed_user(APP_AUTH_USER, APP_AUTH_PASSWORD)

    if not user:
        return (
            jsonify(
                {
                    "status": "error",
                    "error_code": "invalid_credentials",
                    "error": "Invalid username or password.",
                }
            ),
            401,
        )

    token = _issue_auth_token(user)
    return jsonify(
        {
            "status": "success",
            "token": token,
            "expires_in": TOKEN_EXPIRES_SECONDS,
            "user": {"id": user["id"], "username": user["username"]},
        }
    )


@app.route("/api/auth/me", methods=["GET"])
def auth_me():
    user = getattr(g, "current_user", None)
    if not user:
        return (
            jsonify(
                {
                    "status": "error",
                    "error_code": "auth_required",
                    "error": "Authentication required.",
                }
            ),
            401,
        )
    return jsonify(
        {
            "status": "success",
            "user": {"id": user["id"], "username": user["username"]},
        }
    )


@app.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    session.pop("client_id", None)
    return jsonify({"status": "success", "message": "Signed out."})


@app.route("/api/generate-plan", methods=["POST"])
def generate_plan():
    payload_raw = request.get_json(silent=True) or {}
    try:
        user_input = UniversalCareerInput(**payload_raw)
    except ValidationError as exc:
        errors = [
            f"{'.'.join(str(p) for p in err['loc'])}: {err['msg']}"
            for err in exc.errors()
        ]
        return jsonify(
            {"status": "error", "error": "; ".join(errors), "errors": errors}
        ), 400

    try:
        graph = get_career_graph()
        result_state = graph.invoke(
            {
                "user_profile": user_input.model_dump(),
                "assumptions": [],
                "warnings": [],
                "agent_history": [],
            }
        )
        roadmap_data = result_state["final_payload"]
        db.save_new_roadmap(
            roadmap_id=roadmap_data["roadmap_id"],
            career_goal=roadmap_data["career_goal"],
            profile_dict=roadmap_data["user_profile"],
            roadmap_data=roadmap_data,
            reason="Initial universal AI roadmap generated",
            owner_id=_get_owner_id(),
        )
        return jsonify(
            {
                "status": "success",
                "career_goal": roadmap_data["career_goal"],
                "plan": roadmap_data["markdown_plan"],
                "finish_reason": roadmap_data.get("finish_reason", "stop"),
                "roadmap_id": roadmap_data["roadmap_id"],
                "roadmap": roadmap_data,
            }
        )
    except Exception as exc:
        logger.exception("Failed to generate career roadmap")
        err_text = str(exc).lower()
        if "rate_limit" in err_text or "429" in err_text or "tokens per minute" in err_text:
            return (
                jsonify(
                    {
                        "status": "error",
                        "error_code": "groq_rate_limit",
                        "error": "Groq LLM rate limit reached. Please wait a moment and try again.",
                    }
                ),
                429,
            )
        return jsonify({"status": "error", "error": "Failed to generate career roadmap."}), 500


@app.route("/api/roadmaps", methods=["GET"])
def list_roadmaps():
    return jsonify({"status": "success", "roadmaps": db.list_roadmaps(owner_id=_get_owner_id())})


@app.route("/api/roadmaps/<roadmap_id>", methods=["GET"])
def get_roadmap(roadmap_id: str):
    data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404
    return jsonify(
        {
            "status": "success",
            "roadmap": data,
            "versions": db.get_roadmap_versions(roadmap_id),
            "assessment_attempts": db.get_assessment_attempts(roadmap_id),
            "mentor_messages": db.get_mentor_messages(roadmap_id),
        }
    )


@app.route("/api/roadmaps/<roadmap_id>/versions", methods=["GET"])
def get_roadmap_versions(roadmap_id: str):
    if not db.get_roadmap(roadmap_id, owner_id=_get_owner_id()):
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404
    return jsonify(
        {"status": "success", "versions": db.get_roadmap_versions(roadmap_id)}
    )


@app.route("/api/roadmaps/<roadmap_id>/tasks/<task_id>/toggle", methods=["POST"])
def toggle_task(roadmap_id: str, task_id: str):
    roadmap_data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not roadmap_data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404

    body = request.get_json(silent=True) or {}
    matching = [t for t in roadmap_data.get("daily_tasks", []) if t["id"] == task_id]
    if not matching:
        return jsonify({"status": "error", "error": "Task not found."}), 404

    next_completed = (
        bool(body["completed"])
        if "completed" in body
        else not bool(matching[0].get("completed", False))
    )
    hours_logged = float(
        body.get("hours_logged", matching[0].get("estimated_hours", 1.0) if next_completed else 0.0)
    )
    db.upsert_task_progress(roadmap_id, task_id, next_completed, hours_logged)

    result_state = adaptation_graph.invoke(
        {
            "roadmap": roadmap_data,
            "event_type": "task_toggle",
            "event_payload": {"task_id": task_id, "completed": next_completed},
        }
    )
    updated_roadmap = result_state["updated_roadmap"]
    reason = result_state.get("adaptation_reason", "Updated task progress.")
    saved = db.save_roadmap_revision(roadmap_id, updated_roadmap, reason)

    return jsonify(
        {
            "status": "success",
            "adaptation_reason": reason,
            "roadmap": saved,
            "versions": db.get_roadmap_versions(roadmap_id),
        }
    )


@app.route("/api/roadmaps/<roadmap_id>/assessments/generate", methods=["POST"])
def generate_skill_assessment(roadmap_id: str):
    roadmap_data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not roadmap_data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404

    body = request.get_json(silent=True) or {}
    skill_id = str(body.get("skill_id", "")).strip()
    assessment_type = str(body.get("assessment_type", "quiz")).lower()
    if assessment_type not in {"quiz", "practical"}:
        assessment_type = "quiz"

    skills = roadmap_data.get("skill_list", [])
    target = next((s for s in skills if s["id"] == skill_id), None)
    if not target:
        return jsonify({"status": "error", "error": "Skill not found in roadmap."}), 404

    try:
        llm = get_llm()
        if assessment_type == "quiz":
            data, _ = llm.chat_json(
                use_fast=True,
                max_tokens=900,
                system_prompt=(
                    "You are the Assessment Agent. Create 1 rigorous multiple-choice question to test "
                    "real competency in the specified skill. Return JSON: "
                    "{\"title\": str, \"question\": str, \"options\": [4 strings], "
                    "\"correct_option_index\": int (0-3), \"explanation\": str, \"rubric\": [str]}"
                ),
                user_prompt=(
                    f"Career: {roadmap_data['career_goal']}\n"
                    f"Skill: {target['name']} ({target['difficulty_level']})\n"
                    f"Description: {target['description']}\n"
                    f"Criteria: {target.get('assessment_criteria', '')}"
                ),
            )
            options = [str(o) for o in data.get("options", [])][:4]
            if len(options) < 2:
                raise ValueError("Generated assessment lacked answer options.")
            correct_idx = int(data.get("correct_option_index", 0))
            if correct_idx < 0 or correct_idx >= len(options):
                correct_idx = 0
            item = AssessmentItem(
                id=f"assess_{uuid.uuid4().hex[:8]}_{skill_id}",
                title=str(data.get("title") or f"{target['name']} Competency Quiz"),
                skill_id=skill_id,
                skill_name=target["name"],
                assessment_type="quiz",
                question=str(data.get("question") or ""),
                options=options,
                correct_option_index=correct_idx,
                explanation=str(data.get("explanation") or ""),
                rubric=[str(r) for r in data.get("rubric", [])],
            )
        else:
            data, _ = llm.chat_json(
                use_fast=True,
                max_tokens=900,
                system_prompt=(
                    "You are the Assessment Agent. Create 1 practical exercise or scenario prompt "
                    "for the specified skill and career. Return JSON: "
                    "{\"title\": str, \"question\": str, \"explanation\": str, \"rubric\": [3 strings]}"
                ),
                user_prompt=(
                    f"Career: {roadmap_data['career_goal']}\n"
                    f"Skill: {target['name']}\n"
                    f"Criteria: {target.get('assessment_criteria', '')}"
                ),
            )
            item = AssessmentItem(
                id=f"assess_{uuid.uuid4().hex[:8]}_{skill_id}",
                title=str(data.get("title") or f"{target['name']} Practical Check"),
                skill_id=skill_id,
                skill_name=target["name"],
                assessment_type="practical",
                question=str(data.get("question") or ""),
                options=[],
                correct_option_index=None,
                explanation=str(data.get("explanation") or ""),
                rubric=[str(r) for r in data.get("rubric", [])],
            )

        roadmap_data["assessments"] = [item.model_dump(), *roadmap_data.get("assessments", [])]
        saved = db.save_roadmap_revision(
            roadmap_id,
            roadmap_data,
            f"Generated {assessment_type} assessment for skill '{target['name']}'.",
        )
        return jsonify(
            {
                "status": "success",
                "assessment": item.model_dump(),
                "roadmap": saved,
            }
        )
    except Exception as exc:
        logger.exception("Failed to generate skill assessment")
        return jsonify({"status": "error", "error": str(exc)}), 500


@app.route("/api/roadmaps/<roadmap_id>/assessments/submit", methods=["POST"])
def submit_assessment(roadmap_id: str):
    roadmap_data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not roadmap_data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404

    body = request.get_json(silent=True) or {}
    assessment_id = str(body.get("assessment_id", "")).strip()
    assessments = roadmap_data.get("assessments", [])
    item = next((a for a in assessments if a["id"] == assessment_id), None)
    if not item:
        return jsonify({"status": "error", "error": "Assessment not found."}), 404

    try:
        if item["assessment_type"] == "quiz":
            if "selected_option_index" not in body:
                return jsonify(
                    {"status": "error", "error": "selected_option_index is required."}
                ), 400
            selected_idx = int(body["selected_option_index"])
            correct_idx = int(item.get("correct_option_index", 0))
            passed = selected_idx == correct_idx
            score = 88.0 if passed else 35.0
            feedback = (
                f"Correct! {item.get('explanation', '')}".strip()
                if passed
                else f"Incorrect. {item.get('explanation', '')}".strip()
            )
            answers_payload = {"selected_option_index": selected_idx}
        else:
            response_text = str(body.get("response_text", "")).strip()
            if len(response_text) < 10:
                return jsonify(
                    {
                        "status": "error",
                        "error": "Provide a substantive practical response (at least 10 characters).",
                    }
                ), 400
            llm = get_llm()
            eval_data, _ = llm.chat_json(
                use_fast=True,
                max_tokens=700,
                system_prompt=(
                    "You are the Assessment Agent evaluating a student's practical response against rubric criteria. "
                    "Be fair, strict, and constructive. Return JSON: "
                    "{\"score\": number (0-100), \"passed\": bool (true if score >= 70), \"feedback\": str}"
                ),
                user_prompt=(
                    f"Prompt: {item['question']}\n"
                    f"Rubric: {item.get('rubric', [])}\n"
                    f"Student response: {response_text}"
                ),
            )
            score = float(max(0.0, min(100.0, float(eval_data.get("score", 50.0)))))
            passed = bool(eval_data.get("passed", score >= 70.0))
            feedback = str(eval_data.get("feedback") or "Evaluated against practical rubric.")
            answers_payload = {"response_text": response_text}

        attempt = db.record_assessment_attempt(
            roadmap_id=roadmap_id,
            assessment_id=assessment_id,
            skill_id=item["skill_id"],
            score=score,
            passed=passed,
            answers=answers_payload,
            feedback=feedback,
        )

        result_state = adaptation_graph.invoke(
            {
                "roadmap": roadmap_data,
                "event_type": "assessment_submitted",
                "event_payload": {
                    "assessment_id": assessment_id,
                    "skill_id": item["skill_id"],
                    "score": score,
                    "passed": passed,
                },
            }
        )
        updated_roadmap = result_state["updated_roadmap"]
        reason = result_state.get("adaptation_reason", "Evaluated assessment.")
        saved = db.save_roadmap_revision(roadmap_id, updated_roadmap, reason)

        return jsonify(
            {
                "status": "success",
                "attempt": attempt,
                "adaptation_reason": reason,
                "roadmap": saved,
                "assessment_attempts": db.get_assessment_attempts(roadmap_id),
                "versions": db.get_roadmap_versions(roadmap_id),
            }
        )
    except Exception as exc:
        logger.exception("Failed to submit assessment")
        return jsonify({"status": "error", "error": str(exc)}), 500


@app.route("/api/roadmaps/<roadmap_id>/adapt", methods=["POST"])
def adapt_roadmap(roadmap_id: str):
    roadmap_data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not roadmap_data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404

    body = request.get_json(silent=True) or {}

    # Handle approval or dismissal of pending major proposals
    if "approve_proposal_id" in body or "dismiss_proposal_id" in body:
        proposal_id = str(
            body.get("approve_proposal_id") or body.get("dismiss_proposal_id")
        )
        is_approve = "approve_proposal_id" in body
        recs = roadmap_data.get("adaptation_recommendations", [])
        target_rec = next((r for r in recs if r["id"] == proposal_id), None)
        if not target_rec:
            return jsonify({"status": "error", "error": "Proposal not found."}), 404

        if not is_approve:
            for r in recs:
                if r["id"] == proposal_id:
                    r["status"] = "dismissed"
            db.update_proposal_status(proposal_id, "dismissed")
            saved = db.save_roadmap_revision(
                roadmap_id,
                roadmap_data,
                f"User dismissed adaptation proposal '{target_rec['summary']}'.",
            )
            return jsonify(
                {
                    "status": "success",
                    "adaptation_reason": "Proposal dismissed.",
                    "roadmap": saved,
                    "versions": db.get_roadmap_versions(roadmap_id),
                }
            )

        # Approved proposal
        for r in recs:
            if r["id"] == proposal_id:
                r["status"] = "applied"
        db.update_proposal_status(proposal_id, "applied")

        proposed = target_rec.get("proposed_changes", {})
        if proposed.get("event_type") == "career_pivot":
            # Regenerate with new career goal while carrying over profile constraints
            new_profile = dict(roadmap_data["user_profile"])
            new_profile["career_goal"] = proposed.get("career_goal", roadmap_data["career_goal"])
            user_input = UniversalCareerInput(**new_profile)
            result_state = get_career_graph().invoke(
                {
                    "user_profile": user_input.model_dump(),
                    "assumptions": [],
                    "warnings": [],
                    "agent_history": [],
                }
            )
            pivoted = result_state["final_payload"]
            pivoted["roadmap_id"] = roadmap_id
            reason = f"Approved career pivot to '{user_input.career_goal}'."
            saved = db.save_roadmap_revision(roadmap_id, pivoted, reason)
            return jsonify(
                {
                    "status": "success",
                    "adaptation_reason": reason,
                    "roadmap": saved,
                    "versions": db.get_roadmap_versions(roadmap_id),
                }
            )

        # Apply approved schedule change
        proposed["force_apply"] = True
        result_state = adaptation_graph.invoke(
            {
                "roadmap": roadmap_data,
                "event_type": proposed.get("event_type", "schedule_change"),
                "event_payload": proposed,
            }
        )
        updated_roadmap = result_state["updated_roadmap"]
        reason = f"Applied approved adaptation: {target_rec['summary']}."
        saved = db.save_roadmap_revision(roadmap_id, updated_roadmap, reason)
        return jsonify(
            {
                "status": "success",
                "adaptation_reason": reason,
                "roadmap": saved,
                "versions": db.get_roadmap_versions(roadmap_id),
            }
        )

    event_type = str(body.get("event_type", "")).strip()
    allowed_events = {
        "skill_acquired",
        "missed_deadline",
        "schedule_change",
        "career_pivot_request",
    }
    if event_type not in allowed_events:
        return jsonify(
            {
                "status": "error",
                "error": f"event_type must be one of {sorted(allowed_events)}",
            }
        ), 400

    result_state = adaptation_graph.invoke(
        {
            "roadmap": roadmap_data,
            "event_type": event_type,
            "event_payload": body,
        }
    )
    updated_roadmap = result_state["updated_roadmap"]
    reason = result_state.get("adaptation_reason", "Roadmap adapted.")
    proposal = result_state.get("proposed_recommendation")
    if proposal:
        db.save_adaptation_proposal(
            proposal_id=proposal["id"],
            roadmap_id=roadmap_id,
            trigger_event=proposal["trigger"],
            summary=proposal["summary"],
            reason=proposal["reason"],
            requires_approval=proposal["requires_user_approval"],
            proposed_patch=proposal["proposed_changes"],
            status=proposal["status"],
        )

    saved = db.save_roadmap_revision(roadmap_id, updated_roadmap, reason)
    return jsonify(
        {
            "status": "success",
            "requires_approval": bool(result_state.get("requires_approval", False)),
            "proposed_recommendation": proposal,
            "adaptation_reason": reason,
            "roadmap": saved,
            "versions": db.get_roadmap_versions(roadmap_id),
        }
    )


@app.route("/api/roadmaps/<roadmap_id>/mentor", methods=["GET", "POST"])
def mentor_chat(roadmap_id: str):
    roadmap_data = db.get_roadmap(roadmap_id, owner_id=_get_owner_id())
    if not roadmap_data:
        return jsonify({"status": "error", "error": "Roadmap not found."}), 404

    if request.method == "GET":
        return jsonify(
            {
                "status": "success",
                "messages": db.get_mentor_messages(roadmap_id),
            }
        )

    body = request.get_json(silent=True) or {}
    message = str(body.get("message", "")).strip()
    if not message:
        return jsonify({"status": "error", "error": "Message cannot be empty."}), 400

    try:
        recent_history = db.get_mentor_messages(roadmap_id, limit=20)
        db.add_mentor_message(roadmap_id, "user", message)

        roadmap_obj = CareerRoadmapPayload(**roadmap_data)
        mentor_res = run_career_mentor_turn(
            llm=get_llm(),
            rag=rag_pipeline,
            roadmap=roadmap_obj,
            user_message=message,
            recent_history=recent_history,
        )

        updated_roadmap = roadmap_data
        adaptation_info: dict[str, Any] | None = None
        if mentor_res.get("proposed_adaptation"):
            prop = mentor_res["proposed_adaptation"]
            adapt_state = adaptation_graph.invoke(
                {
                    "roadmap": roadmap_data,
                    "event_type": prop["event_type"],
                    "event_payload": prop,
                }
            )
            updated_roadmap = adapt_state["updated_roadmap"]
            reason = adapt_state.get("adaptation_reason", "Mentor adaptation triggered.")
            rec = adapt_state.get("proposed_recommendation")
            if rec:
                db.save_adaptation_proposal(
                    proposal_id=rec["id"],
                    roadmap_id=roadmap_id,
                    trigger_event=rec["trigger"],
                    summary=rec["summary"],
                    reason=rec["reason"],
                    requires_approval=rec["requires_user_approval"],
                    proposed_patch=rec["proposed_changes"],
                    status=rec["status"],
                )
            updated_roadmap = db.save_roadmap_revision(
                roadmap_id, updated_roadmap, reason
            )
            adaptation_info = {
                "requires_approval": bool(adapt_state.get("requires_approval", False)),
                "recommendation": rec,
                "reason": reason,
            }

        assistant_msg = db.add_mentor_message(
            roadmap_id,
            "assistant",
            mentor_res["reply"],
            metadata={
                "rag_citations": mentor_res["rag_citations"],
                "adaptation": adaptation_info,
            },
        )

        return jsonify(
            {
                "status": "success",
                "reply": mentor_res["reply"],
                "finish_reason": mentor_res["finish_reason"],
                "rag_citations": mentor_res["rag_citations"],
                "adaptation": adaptation_info,
                "roadmap": updated_roadmap,
                "messages": db.get_mentor_messages(roadmap_id),
                "assistant_message": assistant_msg,
            }
        )
    except Exception as exc:
        logger.exception("Mentor request failed")
        return jsonify({"status": "error", "error": str(exc)}), 500


@app.route("/api/rag/status", methods=["GET"])
def rag_status():
    return jsonify({"status": "success", **rag_pipeline.status()})


@app.route("/api/rag/ingest", methods=["POST"])
def rag_ingest():
    body = request.get_json(silent=True) or {}
    title = str(body.get("title", "")).strip()
    content = str(body.get("content", "")).strip()
    if not title or not content:
        return jsonify(
            {"status": "error", "error": "Both title and content are required."}
        ), 400

    try:
        result = rag_pipeline.ingest_document(
            title=title,
            content=content,
            source_url=str(body.get("source_url", "")).strip(),
            publisher=str(body.get("publisher", "User Uploaded Material")).strip(),
            publication_date=str(body.get("publication_date", "")).strip(),
            geographical_applicability=str(
                body.get("geographical_applicability", "Global")
            ).strip(),
            domain=str(body.get("domain", "user_uploaded")).strip(),
            verified=bool(body.get("verified", False)),
        )
        return jsonify({"status": "success", **result, "rag_status": rag_pipeline.status()})
    except Exception as exc:
        logger.exception("RAG ingestion failed")
        return jsonify({"status": "error", "error": str(exc)}), 500


@app.route("/api/rag/query", methods=["POST"])
def rag_query():
    body = request.get_json(silent=True) or {}
    query = str(body.get("query", "")).strip()
    engine = str(body.get("engine", "hybrid")).strip().lower()
    if engine not in {"chromadb", "faiss", "hybrid"}:
        engine = "hybrid"
    top_k = max(1, min(10, int(body.get("top_k", 5))))

    if not query:
        return jsonify({"status": "error", "error": "Query cannot be empty."}), 400

    try:
        search_result = rag_pipeline.retrieve_study_resources(
            query=query,
            top_k=top_k,
            engine=engine,
            career_goal=str(body.get("career_goal", "")).strip(),
            country=str(body.get("country", "")).strip(),
            subject=str(body.get("subject", "")).strip(),
            phase=str(body.get("phase", "")).strip(),
            proficiency=str(body.get("proficiency", "")).strip(),
            language=str(body.get("language", "")).strip(),
            resource_type=str(body.get("resource_type", "")).strip(),
            difficulty_level=str(body.get("difficulty_level", "")).strip(),
            cost_tier=str(body.get("cost_tier", "")).strip(),
            content_kind=str(body.get("content_kind", "all")).strip() or "all",
            scope=str(body.get("scope", "active_career")).strip().lower() or "active_career",
            allow_web_search=bool(body.get("allow_web_search", True)),
        )
        return jsonify({"status": "success", **search_result})
    except Exception:
        logger.exception("Study Library search failed")
        return jsonify({"status": "error", "error": "Search is temporarily unavailable. Please try again."}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", debug=False, port=5000)
