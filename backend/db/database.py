from __future__ import annotations

import hashlib
import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

import bcrypt

from config import SQLITE_DB_PATH


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class CareerDatabase:
    """SQLite3 persistence layer for CareerPilot roadmaps, versions, progress, RAG docs, and mentor history."""

    def __init__(self, db_path: Path | str = SQLITE_DB_PATH) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(str(self.db_path), timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS roadmaps (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL DEFAULT 'default',
                    career_goal TEXT NOT NULL,
                    profile_json TEXT NOT NULL,
                    current_version INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS roadmap_versions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    roadmap_id TEXT NOT NULL,
                    version INTEGER NOT NULL,
                    data_json TEXT NOT NULL,
                    adaptation_reason TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    UNIQUE(roadmap_id, version),
                    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS task_progress (
                    roadmap_id TEXT NOT NULL,
                    task_id TEXT NOT NULL,
                    completed INTEGER NOT NULL DEFAULT 0,
                    hours_logged REAL NOT NULL DEFAULT 0.0,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (roadmap_id, task_id),
                    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS assessment_attempts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    roadmap_id TEXT NOT NULL,
                    assessment_id TEXT NOT NULL,
                    skill_id TEXT NOT NULL,
                    score REAL NOT NULL,
                    passed INTEGER NOT NULL,
                    answers_json TEXT NOT NULL,
                    feedback TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS mentor_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    roadmap_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    metadata_json TEXT NOT NULL DEFAULT '{}',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS knowledge_documents (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    source_url TEXT NOT NULL DEFAULT '',
                    publisher TEXT NOT NULL DEFAULT '',
                    publication_date TEXT NOT NULL DEFAULT '',
                    geographical_applicability TEXT NOT NULL DEFAULT 'Global',
                    retrieval_date TEXT NOT NULL,
                    domain TEXT NOT NULL DEFAULT 'general',
                    verified INTEGER NOT NULL DEFAULT 0,
                    content_hash TEXT NOT NULL,
                    chunk_count INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS adaptation_proposals (
                    id TEXT PRIMARY KEY,
                    roadmap_id TEXT NOT NULL,
                    trigger_event TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    requires_approval INTEGER NOT NULL DEFAULT 1,
                    proposed_patch_json TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'pending_approval',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS rag_search_cache (
                    query_hash TEXT PRIMARY KEY,
                    query_text TEXT NOT NULL,
                    provider TEXT NOT NULL,
                    results_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS rag_retrieval_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    query_text TEXT NOT NULL,
                    engine TEXT NOT NULL,
                    local_hits INTEGER NOT NULL DEFAULT 0,
                    dynamic_triggered INTEGER NOT NULL DEFAULT 0,
                    avg_similarity REAL NOT NULL DEFAULT 0.0,
                    verified_hits INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
                """
            )
            existing_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(knowledge_documents)").fetchall()
            }
            if "authority_score" not in existing_cols:
                conn.execute(
                    "ALTER TABLE knowledge_documents ADD COLUMN authority_score REAL NOT NULL DEFAULT 0.5"
                )
            if "expires_at" not in existing_cols:
                conn.execute(
                    "ALTER TABLE knowledge_documents ADD COLUMN expires_at TEXT NOT NULL DEFAULT ''"
                )
            if "is_dynamic" not in existing_cols:
                conn.execute(
                    "ALTER TABLE knowledge_documents ADD COLUMN is_dynamic INTEGER NOT NULL DEFAULT 0"
                )
            roadmap_cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(roadmaps)").fetchall()
            }
            if "owner_id" not in roadmap_cols:
                conn.execute(
                    "ALTER TABLE roadmaps ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'default'"
                )

    def create_user(self, username: str, password: str) -> dict[str, Any]:
        clean_user = username.strip()
        if not clean_user:
            raise ValueError("Username cannot be empty.")
        user_id = f"usr_{uuid.uuid4().hex[:16]}"
        pw_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        now = _utc_now()
        try:
            with self._connect() as conn:
                conn.execute(
                    "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)",
                    (user_id, clean_user, pw_hash, now),
                )
        except sqlite3.IntegrityError as exc:
            raise ValueError(f"Username '{clean_user}' is already registered.") from exc
        return {"id": user_id, "username": clean_user, "created_at": now}

    def get_user_by_username(self, username: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT id, username, password_hash, created_at FROM users WHERE lower(username) = lower(?)",
                (username.strip(),),
            ).fetchone()
        return dict(row) if row else None

    def get_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT id, username, created_at FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
        return dict(row) if row else None

    def verify_user_credentials(self, username: str, password: str) -> dict[str, Any] | None:
        user = self.get_user_by_username(username)
        if not user:
            return None
        try:
            ok = bcrypt.checkpw(password.encode("utf-8"), user["password_hash"].encode("utf-8"))
        except Exception:
            return None
        if not ok:
            return None
        return {"id": user["id"], "username": user["username"], "created_at": user["created_at"]}

    def ensure_seed_user(self, username: str, password: str) -> dict[str, Any] | None:
        if not username or not password:
            return None
        existing = self.get_user_by_username(username)
        if existing:
            return {"id": existing["id"], "username": existing["username"], "created_at": existing["created_at"]}
        return self.create_user(username, password)

    def save_new_roadmap(
        self,
        roadmap_id: str,
        career_goal: str,
        profile_dict: dict[str, Any],
        roadmap_data: dict[str, Any],
        reason: str = "Initial personalized roadmap generated",
        owner_id: str = "default",
    ) -> dict[str, Any]:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO roadmaps (id, owner_id, career_goal, profile_json, current_version, created_at, updated_at)
                VALUES (?, ?, ?, ?, 1, ?, ?)
                """,
                (roadmap_id, owner_id, career_goal, json.dumps(profile_dict), now, now),
            )
            conn.execute(
                """
                INSERT INTO roadmap_versions (roadmap_id, version, data_json, adaptation_reason, created_at)
                VALUES (?, 1, ?, ?, ?)
                """,
                (roadmap_id, json.dumps(roadmap_data), reason, now),
            )
        return roadmap_data

    def save_roadmap_revision(
        self,
        roadmap_id: str,
        roadmap_data: dict[str, Any],
        adaptation_reason: str,
    ) -> dict[str, Any]:
        now = _utc_now()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT current_version FROM roadmaps WHERE id = ?", (roadmap_id,)
            ).fetchone()
            if not row:
                raise KeyError(f"Roadmap '{roadmap_id}' not found.")
            next_version = int(row["current_version"]) + 1
            roadmap_data["version"] = next_version
            roadmap_data["updated_at"] = now

            conn.execute(
                """
                UPDATE roadmaps
                SET career_goal = ?, profile_json = ?, current_version = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    roadmap_data.get("career_goal", ""),
                    json.dumps(roadmap_data.get("user_profile", {})),
                    next_version,
                    now,
                    roadmap_id,
                ),
            )
            conn.execute(
                """
                INSERT INTO roadmap_versions (roadmap_id, version, data_json, adaptation_reason, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (roadmap_id, next_version, json.dumps(roadmap_data), adaptation_reason, now),
            )
        return roadmap_data

    def get_roadmap(
        self, roadmap_id: str, owner_id: str | None = None
    ) -> dict[str, Any] | None:
        with self._connect() as conn:
            if owner_id is not None:
                row = conn.execute(
                    """
                    SELECT rv.data_json
                    FROM roadmaps r
                    JOIN roadmap_versions rv
                      ON rv.roadmap_id = r.id AND rv.version = r.current_version
                    WHERE r.id = ? AND r.owner_id = ?
                    """,
                    (roadmap_id, owner_id),
                ).fetchone()
            else:
                row = conn.execute(
                    """
                    SELECT rv.data_json
                    FROM roadmaps r
                    JOIN roadmap_versions rv
                      ON rv.roadmap_id = r.id AND rv.version = r.current_version
                    WHERE r.id = ?
                    """,
                    (roadmap_id,),
                ).fetchone()
        if not row:
            return None
        return json.loads(row["data_json"])

    def list_roadmaps(self, owner_id: str | None = None) -> list[dict[str, Any]]:
        with self._connect() as conn:
            if owner_id is not None:
                rows = conn.execute(
                    """
                    SELECT r.id, r.career_goal, r.current_version, r.created_at, r.updated_at, rv.data_json
                    FROM roadmaps r
                    JOIN roadmap_versions rv
                      ON rv.roadmap_id = r.id AND rv.version = r.current_version
                    WHERE r.owner_id = ?
                    ORDER BY r.updated_at DESC
                    """,
                    (owner_id,),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT r.id, r.career_goal, r.current_version, r.created_at, r.updated_at, rv.data_json
                    FROM roadmaps r
                    JOIN roadmap_versions rv
                      ON rv.roadmap_id = r.id AND rv.version = r.current_version
                    ORDER BY r.updated_at DESC
                    """
                ).fetchall()

        items: list[dict[str, Any]] = []
        for row in rows:
            data = json.loads(row["data_json"])
            readiness = data.get("readiness_metrics", {})
            items.append(
                {
                    "roadmap_id": row["id"],
                    "career_goal": row["career_goal"],
                    "version": row["current_version"],
                    "readiness_score": readiness.get("preparation_readiness_score", 0.0),
                    "completed_tasks_pct": readiness.get("completed_tasks_pct", 0.0),
                    "domain": data.get("career_profile", {}).get("domain", ""),
                    "created_at": row["created_at"],
                    "updated_at": row["updated_at"],
                }
            )
        return items

    def get_roadmap_versions(self, roadmap_id: str) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT version, adaptation_reason, created_at, data_json
                FROM roadmap_versions
                WHERE roadmap_id = ?
                ORDER BY version DESC
                """,
                (roadmap_id,),
            ).fetchall()

        versions: list[dict[str, Any]] = []
        for row in rows:
            data = json.loads(row["data_json"])
            versions.append(
                {
                    "version": row["version"],
                    "adaptation_reason": row["adaptation_reason"],
                    "created_at": row["created_at"],
                    "career_goal": data.get("career_goal", ""),
                    "readiness_score": data.get("readiness_metrics", {}).get(
                        "preparation_readiness_score", 0.0
                    ),
                    "total_tasks": len(data.get("daily_tasks", [])),
                }
            )
        return versions

    def upsert_task_progress(
        self, roadmap_id: str, task_id: str, completed: bool, hours_logged: float = 0.0
    ) -> None:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO task_progress (roadmap_id, task_id, completed, hours_logged, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(roadmap_id, task_id) DO UPDATE SET
                    completed = excluded.completed,
                    hours_logged = excluded.hours_logged,
                    updated_at = excluded.updated_at
                """,
                (roadmap_id, task_id, 1 if completed else 0, hours_logged, now),
            )

    def record_assessment_attempt(
        self,
        roadmap_id: str,
        assessment_id: str,
        skill_id: str,
        score: float,
        passed: bool,
        answers: dict[str, Any],
        feedback: str,
    ) -> dict[str, Any]:
        now = _utc_now()
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO assessment_attempts
                    (roadmap_id, assessment_id, skill_id, score, passed, answers_json, feedback, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    roadmap_id,
                    assessment_id,
                    skill_id,
                    score,
                    1 if passed else 0,
                    json.dumps(answers),
                    feedback,
                    now,
                ),
            )
            attempt_id = cursor.lastrowid
        return {
            "id": attempt_id,
            "roadmap_id": roadmap_id,
            "assessment_id": assessment_id,
            "skill_id": skill_id,
            "score": score,
            "passed": passed,
            "feedback": feedback,
            "created_at": now,
        }

    def get_assessment_attempts(self, roadmap_id: str) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT id, assessment_id, skill_id, score, passed, feedback, created_at
                FROM assessment_attempts
                WHERE roadmap_id = ?
                ORDER BY id DESC
                """,
                (roadmap_id,),
            ).fetchall()
        return [
            {
                "id": row["id"],
                "assessment_id": row["assessment_id"],
                "skill_id": row["skill_id"],
                "score": row["score"],
                "passed": bool(row["passed"]),
                "feedback": row["feedback"],
                "created_at": row["created_at"],
            }
            for row in rows
        ]

    def add_mentor_message(
        self,
        roadmap_id: str,
        role: str,
        content: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        now = _utc_now()
        meta_dict = metadata or {}
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO mentor_messages (roadmap_id, role, content, metadata_json, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (roadmap_id, role, content, json.dumps(meta_dict), now),
            )
            msg_id = cursor.lastrowid
        return {
            "id": msg_id,
            "roadmap_id": roadmap_id,
            "role": role,
            "content": content,
            "metadata": meta_dict,
            "created_at": now,
        }

    def get_mentor_messages(self, roadmap_id: str, limit: int = 50) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT id, role, content, metadata_json, created_at
                FROM mentor_messages
                WHERE roadmap_id = ?
                ORDER BY id ASC
                LIMIT ?
                """,
                (roadmap_id, limit),
            ).fetchall()
        return [
            {
                "id": row["id"],
                "role": row["role"],
                "content": row["content"],
                "metadata": json.loads(row["metadata_json"]),
                "created_at": row["created_at"],
            }
            for row in rows
        ]

    def register_knowledge_document(
        self,
        doc_id: str,
        title: str,
        content: str,
        source_url: str,
        publisher: str,
        publication_date: str,
        geographical_applicability: str,
        retrieval_date: str,
        domain: str,
        verified: bool,
        chunk_count: int,
        authority_score: float = 0.5,
        expires_at: str = "",
        is_dynamic: bool = False,
    ) -> None:
        now = _utc_now()
        content_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO knowledge_documents
                    (id, title, source_url, publisher, publication_date,
                     geographical_applicability, retrieval_date, domain, verified,
                     content_hash, chunk_count, authority_score, expires_at, is_dynamic, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    title = excluded.title,
                    content_hash = excluded.content_hash,
                    chunk_count = excluded.chunk_count,
                    authority_score = excluded.authority_score,
                    expires_at = excluded.expires_at,
                    retrieval_date = excluded.retrieval_date
                """,
                (
                    doc_id,
                    title,
                    source_url,
                    publisher,
                    publication_date,
                    geographical_applicability,
                    retrieval_date,
                    domain,
                    1 if verified else 0,
                    content_hash,
                    chunk_count,
                    float(authority_score),
                    expires_at,
                    1 if is_dynamic else 0,
                    now,
                ),
            )

    def find_duplicate_document(
        self, source_url: str = "", content: str = ""
    ) -> dict[str, Any] | None:
        content_hash = (
            hashlib.sha256(content.encode("utf-8")).hexdigest() if content else ""
        )
        with self._connect() as conn:
            if source_url:
                row = conn.execute(
                    "SELECT id, title, expires_at FROM knowledge_documents WHERE source_url = ? LIMIT 1",
                    (source_url,),
                ).fetchone()
                if row:
                    return dict(row)
            if content_hash:
                row = conn.execute(
                    "SELECT id, title, expires_at FROM knowledge_documents WHERE content_hash = ? LIMIT 1",
                    (content_hash,),
                ).fetchone()
                if row:
                    return dict(row)
        return None

    def purge_expired_knowledge_documents(self) -> list[str]:
        now = _utc_now()
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT id FROM knowledge_documents WHERE expires_at != '' AND expires_at < ?",
                (now,),
            ).fetchall()
            expired_ids = [r["id"] for r in rows]
            if expired_ids:
                placeholders = ",".join("?" for _ in expired_ids)
                conn.execute(
                    f"DELETE FROM knowledge_documents WHERE id IN ({placeholders})",
                    expired_ids,
                )
            conn.execute("DELETE FROM rag_search_cache WHERE expires_at < ?", (now,))
        return expired_ids

    def get_cached_web_search(self, query_hash: str) -> list[dict[str, Any]] | None:
        now = _utc_now()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT results_json, expires_at FROM rag_search_cache WHERE query_hash = ?",
                (query_hash,),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] < now:
                conn.execute(
                    "DELETE FROM rag_search_cache WHERE query_hash = ?", (query_hash,)
                )
                return None
            return json.loads(row["results_json"])

    def save_cached_web_search(
        self,
        query_hash: str,
        query_text: str,
        provider: str,
        results: list[dict[str, Any]],
        expires_at: str,
    ) -> None:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO rag_search_cache
                    (query_hash, query_text, provider, results_json, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(query_hash) DO UPDATE SET
                    results_json = excluded.results_json,
                    expires_at = excluded.expires_at,
                    created_at = excluded.created_at
                """,
                (query_hash, query_text, provider, json.dumps(results), now, expires_at),
            )

    def log_rag_retrieval(
        self,
        query_text: str,
        engine: str,
        local_hits: int,
        dynamic_triggered: bool,
        avg_similarity: float,
        verified_hits: int,
    ) -> None:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO rag_retrieval_logs
                    (query_text, engine, local_hits, dynamic_triggered, avg_similarity, verified_hits, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    query_text[:300],
                    engine,
                    local_hits,
                    1 if dynamic_triggered else 0,
                    round(float(avg_similarity), 4),
                    verified_hits,
                    now,
                ),
            )

    def get_rag_quality_metrics(self) -> dict[str, Any]:
        with self._connect() as conn:
            agg = conn.execute(
                """
                SELECT COUNT(*) AS total_queries,
                       SUM(dynamic_triggered) AS dynamic_expansions,
                       AVG(avg_similarity) AS mean_similarity,
                       AVG(verified_hits) AS mean_verified_hits
                FROM rag_retrieval_logs
                """
            ).fetchone()
            cache_count = conn.execute(
                "SELECT COUNT(*) AS cnt FROM rag_search_cache"
            ).fetchone()["cnt"]
        return {
            "total_queries": int(agg["total_queries"] or 0),
            "dynamic_expansions": int(agg["dynamic_expansions"] or 0),
            "mean_similarity": round(float(agg["mean_similarity"] or 0.0), 3),
            "mean_verified_hits": round(float(agg["mean_verified_hits"] or 0.0), 2),
            "cached_searches": int(cache_count or 0),
        }

    def list_knowledge_documents(self) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT id, title, source_url, publisher, publication_date,
                       geographical_applicability, retrieval_date, domain,
                       verified, chunk_count, authority_score, expires_at, is_dynamic, created_at
                FROM knowledge_documents
                ORDER BY created_at DESC
                """
            ).fetchall()
        return [
            {
                "id": row["id"],
                "title": row["title"],
                "source_url": row["source_url"],
                "publisher": row["publisher"],
                "publication_date": row["publication_date"],
                "geographical_applicability": row["geographical_applicability"],
                "retrieval_date": row["retrieval_date"],
                "domain": row["domain"],
                "verified": bool(row["verified"]),
                "chunk_count": row["chunk_count"],
                "authority_score": float(row["authority_score"]),
                "expires_at": row["expires_at"],
                "is_dynamic": bool(row["is_dynamic"]),
                "created_at": row["created_at"],
            }
            for row in rows
        ]

    def save_adaptation_proposal(
        self,
        proposal_id: str,
        roadmap_id: str,
        trigger_event: str,
        summary: str,
        reason: str,
        requires_approval: bool,
        proposed_patch: dict[str, Any],
        status: str = "pending_approval",
    ) -> None:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO adaptation_proposals
                    (id, roadmap_id, trigger_event, summary, reason, requires_approval,
                     proposed_patch_json, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    status = excluded.status,
                    updated_at = excluded.updated_at
                """,
                (
                    proposal_id,
                    roadmap_id,
                    trigger_event,
                    summary,
                    reason,
                    1 if requires_approval else 0,
                    json.dumps(proposed_patch),
                    status,
                    now,
                    now,
                ),
            )

    def update_proposal_status(self, proposal_id: str, status: str) -> None:
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                "UPDATE adaptation_proposals SET status = ?, updated_at = ? WHERE id = ?",
                (status, now, proposal_id),
            )
