from __future__ import annotations

import json
import re
from typing import Any

from agents.llm import GroqClient
from rag.pipeline import DualVectorRAGPipeline
from schemas.career import CareerRoadmapPayload


def run_career_mentor_turn(
    llm: GroqClient,
    rag: DualVectorRAGPipeline,
    roadmap: CareerRoadmapPayload,
    user_message: str,
    recent_history: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Conversational AI Career Mentor grounded in the user's current roadmap,
    progress, skill gaps, and RAG knowledge base.
    Detects adaptation intents (e.g., changing daily hours or career pivot) and routes
    them cleanly to the adaptation & validation workflow.
    """
    msg_lower = user_message.lower()
    proposed_adaptation: dict[str, Any] | None = None

    # Detect explicit daily hours change request (e.g. "Change my roadmap to 2 hours per day")
    hours_match = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\s*(?:per|a|each)?\s*day", msg_lower
    )
    if hours_match and any(w in msg_lower for w in ("change", "update", "adapt", "switch", "set")):
        new_hours = float(hours_match.group(1))
        if 0.5 <= new_hours <= 24:
            proposed_adaptation = {
                "event_type": "schedule_change",
                "study_hours": new_hours,
                "duration": roadmap.user_profile.duration,
            }

    # Detect career switch request
    if proposed_adaptation is None and any(
        phrase in msg_lower
        for phrase in ("switch to", "change career", "pivot to", "another career")
    ):
        proposed_adaptation = {
            "event_type": "career_pivot_request",
            "career_goal": user_message,
        }

    # Retrieve relevant RAG context for this question
    rag_refs = rag.retrieve(
        query=f"{roadmap.career_goal} {user_message}",
        top_k=3,
        engine=roadmap.user_profile.rag_engine,
    )

    next_tasks = [t for t in roadmap.daily_tasks if not t.completed][:5]
    top_gaps = roadmap.skill_gap_analysis.prioritized_gaps[:6]

    context_summary = {
        "career_goal": roadmap.career_goal,
        "version": roadmap.version,
        "readiness_score": roadmap.readiness_metrics.preparation_readiness_score,
        "completed_tasks_pct": roadmap.readiness_metrics.completed_tasks_pct,
        "study_hours_per_day": roadmap.user_profile.study_hours,
        "duration_days": roadmap.user_profile.duration,
        "is_regulated": roadmap.career_profile.is_regulated_profession,
        "next_pending_tasks": [
            {"id": t.id, "day": t.day, "title": t.title, "hours": t.estimated_hours}
            for t in next_tasks
        ],
        "top_skill_gaps": [
            {
                "skill": g.skill_name,
                "current": g.current_proficiency,
                "target": g.required_proficiency,
                "source": g.proficiency_source,
                "prereq_gaps": g.prerequisite_gaps,
            }
            for g in top_gaps
        ],
        "rag_context": [
            {"title": r.title, "verified": r.verified, "snippet": r.snippet}
            for r in rag_refs
        ],
    }

    history_messages = [
        {"role": m["role"], "content": m["content"]}
        for m in recent_history[-8:]
        if m.get("role") in {"user", "assistant"}
    ]
    history_messages.append({"role": "user", "content": user_message})

    system_prompt = (
        "You are CareerPilot AI Mentor, a grounded, rigorous career preparation coach.\n"
        "You have full visibility into the student's active roadmap JSON summary below.\n"
        "Rules:\n"
        "1. Answer directly using the student's actual next tasks, skill gaps, prerequisites, and readiness score.\n"
        "2. Never fabricate course URLs, salaries, or guaranteed job outcomes.\n"
        "3. If a question asks about regulated licensing and verified RAG sources are limited, state uncertainty honestly.\n"
        "4. Keep responses structured, actionable, and concise.\n\n"
        f"Active Student Roadmap Context:\n{json.dumps(context_summary, indent=2)}"
    )

    reply_text, finish_reason = llm.chat_text(
        system_prompt=system_prompt,
        messages=history_messages,
        use_fast=False,
        temperature=0.3,
        max_tokens=1500,
    )

    return {
        "reply": reply_text,
        "finish_reason": finish_reason,
        "rag_citations": [r.model_dump() for r in rag_refs],
        "proposed_adaptation": proposed_adaptation,
    }
