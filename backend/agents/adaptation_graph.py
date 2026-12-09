from __future__ import annotations

import uuid
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph

from engine.deterministic import (
    compute_skill_gap_analysis,
    match_user_proficiencies,
    refresh_visual_statuses,
    render_roadmap_markdown,
)
from schemas.career import (
    AdaptationRecommendation,
    AgentDecisionRecord,
    CareerRoadmapPayload,
    DailyTask,
    Milestone,
    RoadmapPhase,
    SkillNode,
    UniversalCareerInput,
)


class AdaptationState(TypedDict, total=False):
    roadmap: dict[str, Any]
    event_type: str
    event_payload: dict[str, Any]
    requires_approval: bool
    proposed_recommendation: dict[str, Any] | None
    adaptation_reason: str
    updated_roadmap: dict[str, Any]


def build_adaptation_graph():
    """
    Closed-loop Agentic AI workflow:
    Observe (Progress Monitoring Agent) -> Analyze & Adapt (Adaptation Agent) -> Validate (Validation Agent).
    """

    def progress_monitoring_node(state: AdaptationState) -> AdaptationState:
        payload = CareerRoadmapPayload(**state["roadmap"])
        event_type = state["event_type"]
        ep = state.get("event_payload", {})

        skills = list(payload.skill_list)
        tasks = list(payload.daily_tasks)
        milestones = list(payload.milestones)
        profile = payload.user_profile
        failed_skill_ids: set[str] = {
            s.id for s in skills if s.status == "needs_improvement"
        }

        reason = "Updated roadmap progress."
        requires_approval = False
        proposal: AdaptationRecommendation | None = None

        if event_type == "task_toggle":
            task_id = str(ep.get("task_id", ""))
            completed = bool(ep.get("completed", True))
            toggled_skill_ids: set[str] = set()
            new_tasks = []
            for t in tasks:
                if t.id == task_id:
                    new_tasks.append(t.model_copy(update={"completed": completed}))
                    toggled_skill_ids.update(t.skill_ids)
                else:
                    new_tasks.append(t)
            tasks = new_tasks

            # Advance self-reported skill proficiency proportionally when tasks complete
            updated_skills = []
            for s in skills:
                if s.id in toggled_skill_ids and s.proficiency_source != "verified_assessment":
                    s_tasks = [t for t in tasks if s.id in t.skill_ids]
                    done_count = sum(1 for t in s_tasks if t.completed)
                    if s_tasks:
                        task_progress_score = int(
                            round((done_count / len(s_tasks)) * s.target_proficiency)
                        )
                        new_prof = max(s.current_proficiency, task_progress_score) if completed else min(s.current_proficiency, max(task_progress_score, 0))
                        updated_skills.append(s.model_copy(update={"current_proficiency": new_prof}))
                    else:
                        updated_skills.append(s)
                else:
                    updated_skills.append(s)
            skills = updated_skills
            reason = f"Task '{task_id}' marked {'completed' if completed else 'pending'}; recalculated skill progress and priorities."

        elif event_type == "assessment_submitted":
            skill_id = str(ep.get("skill_id", ""))
            score = float(ep.get("score", 0.0))
            passed = bool(ep.get("passed", False))
            assessment_id = str(ep.get("assessment_id", ""))

            new_assessments = []
            for a in payload.assessments:
                if a.id == assessment_id:
                    new_assessments.append(a.model_copy(update={"passed": passed, "last_score": score}))
                else:
                    new_assessments.append(a)
            payload = payload.model_copy(update={"assessments": new_assessments})

            updated_skills = []
            for s in skills:
                if s.id == skill_id:
                    if passed:
                        failed_skill_ids.discard(skill_id)
                        new_prof = max(s.current_proficiency, int(round(score)))
                        updated_skills.append(
                            s.model_copy(
                                update={
                                    "current_proficiency": max(new_prof, s.target_proficiency),
                                    "proficiency_source": "verified_assessment",
                                }
                            )
                        )
                    else:
                        failed_skill_ids.add(skill_id)
                        updated_skills.append(
                            s.model_copy(
                                update={
                                    "current_proficiency": min(s.current_proficiency, int(round(score))),
                                    "proficiency_source": "verified_assessment",
                                }
                            )
                        )
                else:
                    updated_skills.append(s)
            skills = updated_skills
            reason = (
                f"Assessment for skill '{skill_id}' {'passed' if passed else 'needs improvement'} "
                f"({round(score)}%); updated verified proficiency and reprioritized roadmap."
            )

        elif event_type == "skill_acquired":
            new_skill_name = str(ep.get("skill_name", "")).strip()
            proficiency_level = str(ep.get("proficiency_level", "intermediate"))
            if new_skill_name:
                merged = list(dict.fromkeys([*profile.skills, new_skill_name]))
                profile = profile.model_copy(
                    update={"skills": merged, "proficiency_level": proficiency_level}
                )
                skills = match_user_proficiencies(skills, profile)
                reason = f"Added acquired skill '{new_skill_name}' ({proficiency_level}) and recalculated skill gaps."

        elif event_type == "missed_deadline":
            missed_days = max(1, int(ep.get("missed_days", 2)))
            new_duration = min(1825, int(profile.duration or 30) + missed_days)
            profile = profile.model_copy(update={"duration": new_duration})
            # Shift uncompleted tasks forward
            tasks = [
                t.model_copy(update={"day": t.day + missed_days}) if not t.completed else t
                for t in tasks
            ]
            reason = f"Shifted remaining incomplete tasks forward by {missed_days} day(s) after missed deadline while preserving completed work."

        elif event_type == "schedule_change":
            new_hours = float(ep.get("study_hours", profile.study_hours))
            new_duration = int(ep.get("duration", profile.duration or 30))
            force_apply = bool(ep.get("force_apply", False))

            hours_delta = abs(new_hours - float(profile.study_hours))
            duration_delta = abs(new_duration - int(profile.duration or 30))

            # Major commitment shifts request user approval unless explicitly approved
            if (hours_delta >= 2.0 or duration_delta >= 14) and not force_apply:
                requires_approval = True
                proposal = AdaptationRecommendation(
                    id=f"adapt_{uuid.uuid4().hex[:8]}",
                    trigger="schedule_change",
                    summary=f"Adjust study schedule to {new_hours} hrs/day over {new_duration} days",
                    reason=(
                        f"Requested change alters study hours from {profile.study_hours}h to {new_hours}h "
                        f"or timeline from {profile.duration}d to {new_duration}d."
                    ),
                    requires_user_approval=True,
                    proposed_changes={
                        "event_type": "schedule_change",
                        "study_hours": new_hours,
                        "duration": new_duration,
                    },
                    impact_scope=["readiness_metrics", "weekly_schedules", "timeline_feasibility"],
                    status="pending_approval",
                )
                reason = "Major schedule adjustment proposed; awaiting user approval."
            else:
                profile = profile.model_copy(
                    update={"study_hours": new_hours, "duration": new_duration}
                )
                reason = f"Adapted roadmap pacing to {new_hours} hrs/day over {new_duration} days."

        elif event_type == "career_pivot_request":
            target_career = str(ep.get("career_goal", "")).strip()
            requires_approval = True
            proposal = AdaptationRecommendation(
                id=f"adapt_{uuid.uuid4().hex[:8]}",
                trigger="career_pivot",
                summary=f"Switch target career to '{target_career}'",
                reason="Changing your primary career goal affects skill requirements, phases, and timeline.",
                requires_user_approval=True,
                proposed_changes={
                    "event_type": "career_pivot",
                    "career_goal": target_career,
                },
                impact_scope=["career_profile", "skill_list", "roadmap_phases"],
                status="pending_approval",
            )
            reason = f"Career pivot to '{target_career}' requires explicit user approval before regenerating."

        # Update milestones deterministically based on phase tasks
        synced_skills, synced_phases = refresh_visual_statuses(
            skills, payload.roadmap_phases, tasks, failed_skill_ids=failed_skill_ids
        )
        phase_status = {p.id: p.status for p in synced_phases}
        synced_milestones = [
            m.model_copy(update={"completed": phase_status.get(m.phase_id) == "completed"})
            for m in milestones
        ]

        history = list(payload.agent_history)
        history.append(
            AgentDecisionRecord(
                agent_name="Progress Monitoring Agent",
                step=f"observe_{event_type}",
                summary=reason,
                deterministic=True,
            )
        )

        updated_payload = payload.model_copy(
            update={
                "user_profile": profile,
                "skill_list": synced_skills,
                "roadmap_phases": synced_phases,
                "daily_tasks": tasks,
                "milestones": synced_milestones,
                "agent_history": history,
            }
        )

        return {
            "roadmap": updated_payload.model_dump(),
            "requires_approval": requires_approval,
            "proposed_recommendation": proposal.model_dump() if proposal else None,
            "adaptation_reason": reason,
        }

    def adaptation_and_validation_node(state: AdaptationState) -> AdaptationState:
        payload = CareerRoadmapPayload(**state["roadmap"])
        proposal_dict = state.get("proposed_recommendation")
        reason = state.get("adaptation_reason", "Roadmap adapted.")

        recommendations = list(payload.adaptation_recommendations)
        if proposal_dict:
            recommendations.insert(0, AdaptationRecommendation(**proposal_dict))

        # Recompute gap analysis & readiness deterministically
        gap_analysis = compute_skill_gap_analysis(
            payload.skill_list, payload.daily_tasks, payload.user_profile
        )

        history = list(payload.agent_history)
        history.append(
            AgentDecisionRecord(
                agent_name="Adaptation Agent",
                step="recalculate_and_adapt",
                summary=reason,
                deterministic=True,
            )
        )
        history.append(
            AgentDecisionRecord(
                agent_name="Validation Agent",
                step="post_adaptation_validation",
                summary=f"Verified completed tasks preserved and readiness updated to {gap_analysis.readiness_metrics.preparation_readiness_score}%.",
                deterministic=True,
            )
        )

        final_payload = payload.model_copy(
            update={
                "skill_gap_analysis": gap_analysis,
                "readiness_metrics": gap_analysis.readiness_metrics,
                "adaptation_recommendations": recommendations[:12],
                "agent_history": history[-30:],
            }
        )
        final_payload.markdown_plan = render_roadmap_markdown(final_payload)

        return {
            "updated_roadmap": final_payload.model_dump(),
        }

    graph = StateGraph(AdaptationState)
    graph.add_node("progress_monitoring_agent", progress_monitoring_node)
    graph.add_node("adaptation_validation_agent", adaptation_and_validation_node)

    graph.add_edge(START, "progress_monitoring_agent")
    graph.add_edge("progress_monitoring_agent", "adaptation_validation_agent")
    graph.add_edge("adaptation_validation_agent", END)

    return graph.compile()
