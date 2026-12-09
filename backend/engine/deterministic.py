from __future__ import annotations

import math
from collections import defaultdict, deque
from datetime import date
from typing import Iterable

from schemas.career import (
    CareerRoadmapPayload,
    DailyTask,
    ReadinessMetrics,
    RoadmapPhase,
    SkillDependencyEdge,
    SkillGapAnalysis,
    SkillGapItem,
    SkillNode,
    UniversalCareerInput,
)

IMPORTANCE_WEIGHTS = {
    "critical": 1.0,
    "high": 0.8,
    "medium": 0.55,
    "supporting": 0.35,
}

PROFICIENCY_LEVEL_BASE = {
    "beginner": 25,
    "intermediate": 55,
    "advanced": 78,
    "expert": 90,
}


def _tokens(text: str) -> set[str]:
    cleaned = "".join(ch.lower() if ch.isalnum() else " " for ch in text)
    return {tok for tok in cleaned.split() if len(tok) > 1}


def match_user_proficiencies(
    skills: list[SkillNode],
    user_profile: UniversalCareerInput,
) -> list[SkillNode]:
    """Deterministically evaluate user's self-reported existing skills against discovered skills."""
    level_key = (user_profile.proficiency_level or "beginner").strip().lower()
    base_score = PROFICIENCY_LEVEL_BASE.get(level_key, 35)
    user_skill_pairs = [
        (raw, _tokens(raw)) for raw in user_profile.skills if raw.strip()
    ]

    updated: list[SkillNode] = []
    for skill in skills:
        # Preserve already verified assessment scores during adaptation
        if skill.proficiency_source == "verified_assessment":
            updated.append(skill)
            continue

        skill_lower = skill.name.lower()
        skill_toks = _tokens(skill.name)
        matched_score = skill.current_proficiency

        for raw, u_toks in user_skill_pairs:
            raw_lower = raw.lower()
            if raw_lower == skill_lower or (
                len(raw_lower) >= 3 and (raw_lower in skill_lower or skill_lower in raw_lower)
            ):
                matched_score = max(matched_score, base_score + 15)
            elif skill_toks and u_toks:
                overlap = len(skill_toks & u_toks)
                if overlap > 0 and overlap / max(len(u_toks), 1) >= 0.5:
                    matched_score = max(matched_score, base_score)

        # Clamp and weight importance deterministically
        skill_copy = skill.model_copy(
            update={
                "current_proficiency": min(matched_score, 95),
                "proficiency_source": "self_reported",
                "importance_weight": IMPORTANCE_WEIGHTS.get(skill.importance, 0.75),
            }
        )
        updated.append(skill_copy)

    return updated


def enforce_skill_dag(
    skills: list[SkillNode],
) -> tuple[list[SkillNode], list[SkillDependencyEdge], list[str]]:
    """
    Validate and topologically order skill prerequisites (Kahn's algorithm).
    Removes invalid/cyclic prerequisites deterministically so dependent skills never precede prerequisites.
    """
    by_id = {s.id: s for s in skills}
    warnings: list[str] = []

    # Filter out unknown or self-referential prerequisites
    cleaned_prereqs: dict[str, list[str]] = {}
    for s in skills:
        valid = []
        for pid in s.prerequisite_ids:
            if pid in by_id and pid != s.id and pid not in valid:
                valid.append(pid)
        cleaned_prereqs[s.id] = valid

    # Build graph: prereq -> dependent
    in_degree = {s.id: len(cleaned_prereqs[s.id]) for s in skills}
    dependents: dict[str, list[str]] = defaultdict(list)
    for sid, pids in cleaned_prereqs.items():
        for pid in pids:
            dependents[pid].append(sid)

    queue = deque([s.id for s in skills if in_degree[s.id] == 0])
    ordered_ids: list[str] = []

    while queue:
        curr = queue.popleft()
        ordered_ids.append(curr)
        for dep in dependents[curr]:
            in_degree[dep] -= 1
            if in_degree[dep] == 0:
                queue.append(dep)

    # Break any remaining cycle deterministically
    if len(ordered_ids) < len(skills):
        remaining = [s.id for s in skills if s.id not in ordered_ids]
        warnings.append(
            f"Resolved cyclic skill dependency among: {', '.join(by_id[r].name for r in remaining)}."
        )
        for rid in remaining:
            cleaned_prereqs[rid] = [
                pid for pid in cleaned_prereqs[rid] if pid in ordered_ids
            ]
            ordered_ids.append(rid)

    ordered_skills: list[SkillNode] = []
    edges: list[SkillDependencyEdge] = []
    for sid in ordered_ids:
        prereqs = cleaned_prereqs[sid]
        ordered_skills.append(by_id[sid].model_copy(update={"prerequisite_ids": prereqs}))
        for pid in prereqs:
            edges.append(
                SkillDependencyEdge(
                    source=pid,
                    target=sid,
                    relationship="prerequisite",
                )
            )

    return ordered_skills, edges, warnings


def optimize_schedule_for_budget(
    skills: list[SkillNode],
    user_profile: UniversalCareerInput,
) -> tuple[list[SkillNode], str | None]:
    """
    Intelligently scope skill effort hours to fit the user's available learning time
    when possible, prioritizing critical/high-importance skills and preserving
    completed or verified competencies. Never fabricates feasibility when even
    the minimum viable core (4h/skill floor) exceeds available hours.
    """
    available_hours = max(1.0, float(user_profile.study_hours) * int(user_profile.duration or 30))

    def _rem(s: SkillNode) -> float:
        deficit = max(0, s.target_proficiency - s.current_proficiency)
        ratio = (deficit / s.target_proficiency) if s.target_proficiency > 0 else 0.0
        return s.estimated_hours * ratio

    total_rem = sum(_rem(s) for s in skills)
    if total_rem <= available_hours or not skills:
        return skills, None

    # Target 92% of available hours to leave buffer for review & assessments
    target_budget = available_hours * 0.92
    min_skill_floor = 4.0

    # Tier 1: Compress supporting/medium skills first, then high/critical if needed
    updated = list(skills)
    for tier_importances in ({"supporting", "medium"}, {"high", "critical"}):
        current_rem = sum(_rem(s) for s in updated)
        if current_rem <= target_budget:
            break
        excess = current_rem - target_budget
        tier_indices = [
            i
            for i, s in enumerate(updated)
            if s.importance in tier_importances
            and s.proficiency_source != "verified_assessment"
            and _rem(s) > min_skill_floor
        ]
        tier_reducible = sum(max(0.0, _rem(updated[i]) - min_skill_floor) for i in tier_indices)
        if tier_reducible <= 0:
            continue
        reduce_ratio = min(1.0, excess / tier_reducible)
        for i in tier_indices:
            s = updated[i]
            rem = _rem(s)
            reducible = max(0.0, rem - min_skill_floor)
            new_rem = rem - (reducible * reduce_ratio)
            deficit = max(1, s.target_proficiency - s.current_proficiency)
            ratio = deficit / max(s.target_proficiency, 1)
            new_est = round(max(min_skill_floor, new_rem / max(ratio, 0.2)), 1)
            updated[i] = s.model_copy(update={"estimated_hours": new_est})

    final_rem = round(sum(_rem(s) for s in updated), 1)
    note = (
        f"Optimized skill effort allocation from {round(total_rem, 1)}h to {final_rem}h "
        f"against your {round(available_hours, 1)}h study budget ({user_profile.study_hours}h/day × {user_profile.duration}d) "
        f"by focusing non-critical skills on core practical competencies."
    )
    return updated, note


def compute_skill_gap_analysis(
    skills: list[SkillNode],
    daily_tasks: Iterable[DailyTask],
    user_profile: UniversalCareerInput,
) -> SkillGapAnalysis:
    """
    Deterministic Python computation for skill deficits, priority ranking,
    prerequisite gaps, effort hours, and preparation readiness.
    """
    tasks_list = list(daily_tasks)
    completed_tasks = sum(1 for t in tasks_list if t.completed)
    completed_tasks_pct = (
        round((completed_tasks / len(tasks_list)) * 100.0, 1) if tasks_list else 0.0
    )

    # Count how many skills depend on each skill (unlock impact)
    unlock_count: dict[str, int] = defaultdict(int)
    for s in skills:
        for pid in s.prerequisite_ids:
            unlock_count[pid] += 1
    max_unlock = max(unlock_count.values(), default=1)

    skill_map = {s.id: s for s in skills}
    missing_skills: list[str] = []
    skill_deficits: dict[str, int] = {}
    gap_items: list[SkillGapItem] = []

    total_estimated_hours = 0.0
    remaining_estimated_hours = 0.0

    weighted_target_sum = 0.0
    weighted_self_reported_sum = 0.0
    weighted_verified_sum = 0.0

    for s in skills:
        deficit = max(0, s.target_proficiency - s.current_proficiency)
        is_missing = s.current_proficiency == 0
        if is_missing:
            missing_skills.append(s.name)
        skill_deficits[s.name] = deficit

        # Remaining hours scale with deficit ratio
        if s.target_proficiency > 0:
            remaining_ratio = deficit / s.target_proficiency
        else:
            remaining_ratio = 0.0
        total_estimated_hours += s.estimated_hours
        remaining_estimated_hours += round(s.estimated_hours * remaining_ratio, 1)

        weight = IMPORTANCE_WEIGHTS.get(s.importance, 0.75)
        weighted_target_sum += weight * s.target_proficiency

        effective_attainment = min(s.current_proficiency, s.target_proficiency)
        if s.proficiency_source == "verified_assessment":
            weighted_verified_sum += weight * effective_attainment
            weighted_self_reported_sum += weight * effective_attainment
        else:
            # Self-reported counts toward coverage, clearly separated from verified
            weighted_self_reported_sum += weight * effective_attainment

        prereq_gaps = [
            skill_map[pid].name
            for pid in s.prerequisite_ids
            if pid in skill_map and skill_map[pid].current_proficiency < skill_map[pid].target_proficiency
        ]

        unlock_factor = unlock_count[s.id] / max(max_unlock, 1)
        # Deterministic priority score: importance (45%) + deficit (40%) + prerequisite unlock value (15%)
        priority_score = round(
            (weight * 0.45) + ((deficit / 100.0) * 0.40) + (unlock_factor * 0.15),
            4,
        )

        gap_items.append(
            SkillGapItem(
                skill_id=s.id,
                skill_name=s.name,
                category=s.category,
                importance=s.importance,
                current_proficiency=s.current_proficiency,
                proficiency_source=s.proficiency_source,
                required_proficiency=s.target_proficiency,
                deficit=deficit,
                priority_score=priority_score,
                priority_rank=0,
                prerequisite_gaps=prereq_gaps,
                estimated_hours=round(s.estimated_hours * remaining_ratio, 1),
                is_missing=is_missing,
            )
        )

    # Sort descending by priority_score, putting zero-deficit items last
    gap_items.sort(key=lambda g: (g.deficit > 0, g.priority_score), reverse=True)
    for idx, item in enumerate(gap_items, start=1):
        item.priority_rank = idx

    self_reported_pct = (
        round((weighted_self_reported_sum / weighted_target_sum) * 100.0, 1)
        if weighted_target_sum > 0
        else 0.0
    )
    verified_pct = (
        round((weighted_verified_sum / weighted_target_sum) * 100.0, 1)
        if weighted_target_sum > 0
        else 0.0
    )

    # Preparation readiness combines verified mastery (50%), task completion (30%), self-reported baseline (20%)
    preparation_readiness = round(
        min(
            100.0,
            (verified_pct * 0.50) + (completed_tasks_pct * 0.30) + (self_reported_pct * 0.20),
        ),
        1,
    )

    study_hours = max(float(user_profile.study_hours), 0.5)
    available_days = int(user_profile.duration or 30)
    estimated_days_required = max(1, math.ceil(remaining_estimated_hours / study_hours))
    timeline_feasible = estimated_days_required <= available_days

    timeline_warning = ""
    if not timeline_feasible:
        timeline_warning = (
            f"Your target of {available_days} days ({round(available_days * study_hours, 1)} available hrs "
            f"at {study_hours} hrs/day) is tighter than the estimated {round(remaining_estimated_hours, 1)} hrs "
            f"needed (~{estimated_days_required} days). Consider extending your target date to {estimated_days_required} days "
            f"or focusing first on critical foundational milestones."
        )

    est_completion = date.fromordinal(date.today().toordinal() + estimated_days_required).isoformat()

    readiness_metrics = ReadinessMetrics(
        preparation_readiness_score=preparation_readiness,
        self_reported_coverage_pct=self_reported_pct,
        verified_assessment_coverage_pct=verified_pct,
        completed_tasks_pct=completed_tasks_pct,
        total_estimated_hours=round(total_estimated_hours, 1),
        remaining_estimated_hours=round(remaining_estimated_hours, 1),
        estimated_days_required=estimated_days_required,
        available_days=available_days,
        timeline_feasible=timeline_feasible,
        timeline_warning=timeline_warning,
        recommended_duration_days=max(available_days, estimated_days_required),
        estimated_completion_date=est_completion,
    )

    return SkillGapAnalysis(
        total_skills=len(skills),
        missing_skills=missing_skills,
        skill_deficits=skill_deficits,
        prioritized_gaps=gap_items,
        total_estimated_hours=round(total_estimated_hours, 1),
        readiness_metrics=readiness_metrics,
    )


def refresh_visual_statuses(
    skills: list[SkillNode],
    phases: list[RoadmapPhase],
    tasks: list[DailyTask],
    failed_skill_ids: set[str] | None = None,
) -> tuple[list[SkillNode], list[RoadmapPhase]]:
    """
    Assign deterministic visual statuses:
    - completed (green)
    - in_progress (blue)
    - recommended_next (purple)
    - needs_improvement (orange)
    - locked / pending (grey)
    """
    failed_ids = failed_skill_ids or set()
    tasks_by_skill: dict[str, list[DailyTask]] = defaultdict(list)
    for task in tasks:
        for sid in task.skill_ids:
            tasks_by_skill[sid].append(task)

    skill_status_map: dict[str, str] = {}
    first_ready_assigned = False

    # First pass: completed, needs_improvement, in_progress
    for s in skills:
        s_tasks = tasks_by_skill.get(s.id, [])
        all_tasks_done = bool(s_tasks) and all(t.completed for t in s_tasks)
        some_tasks_done = any(t.completed for t in s_tasks)

        if s.id in failed_ids:
            skill_status_map[s.id] = "needs_improvement"
        elif (
            s.current_proficiency >= s.target_proficiency
            and (s.proficiency_source == "verified_assessment" or all_tasks_done)
        ):
            skill_status_map[s.id] = "completed"
        elif some_tasks_done:
            skill_status_map[s.id] = "in_progress"
        else:
            skill_status_map[s.id] = "pending"

    # Second pass: prerequisite locking and recommended_next
    updated_skills: list[SkillNode] = []
    for s in skills:
        curr_status = skill_status_map[s.id]
        if curr_status == "pending":
            prereqs_met = all(
                skill_status_map.get(pid) == "completed"
                or any(
                    other.id == pid and other.current_proficiency >= other.target_proficiency
                    for other in skills
                )
                for pid in s.prerequisite_ids
            )
            if not prereqs_met and s.prerequisite_ids:
                curr_status = "locked"
            elif not first_ready_assigned:
                curr_status = "recommended_next"
                first_ready_assigned = True

        skill_status_map[s.id] = curr_status
        updated_skills.append(s.model_copy(update={"status": curr_status}))

    updated_phases: list[RoadmapPhase] = []
    tasks_by_id = {t.id: t for t in tasks}
    for idx, phase in enumerate(phases):
        phase_task_states = [
            tasks_by_id[t.id].completed if t.id in tasks_by_id else t.completed
            for t in phase.daily_tasks
        ]
        if phase_task_states and all(phase_task_states):
            p_status = "completed"
        elif any(phase_task_states):
            p_status = "in_progress"
        elif idx == 0 or (updated_phases and updated_phases[-1].status == "completed"):
            p_status = "recommended_next"
        else:
            p_status = "pending"

        synced_phase_tasks = [
            tasks_by_id.get(t.id, t) for t in phase.daily_tasks
        ]
        updated_phases.append(
            phase.model_copy(
                update={"status": p_status, "daily_tasks": synced_phase_tasks}
            )
        )

    return updated_skills, updated_phases


def render_roadmap_markdown(payload: CareerRoadmapPayload) -> str:
    """Deterministically format structured CareerRoadmapPayload into rich Markdown with GFM tables."""
    cp = payload.career_profile
    rm = payload.readiness_metrics
    lines: list[str] = [
        f"# {cp.title} — Personalized Career Preparation Roadmap",
        "",
        f"> **Domain:** {cp.domain} | **Objective:** {payload.user_profile.career_objective.replace('_', ' ').title()} | "
        f"**Version:** v{payload.version} | **Pace:** {payload.user_profile.study_hours} hrs/day ({payload.user_profile.duration} days)",
        "",
        "## Career Overview",
        cp.description,
        "",
    ]

    if cp.is_regulated_profession or cp.mandatory_qualifications or cp.licensing_and_legal_notes:
        lines.extend(
            [
                "## Eligibility, Licensing & Mandatory Qualifications",
                cp.licensing_and_legal_notes
                or "This domain involves formal qualifications or regulated licensing separate from self-paced skill preparation.",
                "",
            ]
        )
        if cp.mandatory_qualifications:
            lines.extend([f"- {item}" for item in cp.mandatory_qualifications])
            lines.append("")

    if payload.warnings:
        lines.append("## Warnings & Feasibility Notes")
        for w in payload.warnings:
            lines.append(f"- **Warning:** {w}")
        lines.append("")

    lines.extend(
        [
            "## Readiness & Skill Gap Summary",
            f"- **Preparation Readiness Score:** {rm.preparation_readiness_score}% *(self-reported coverage: {rm.self_reported_coverage_pct}%, verified assessment coverage: {rm.verified_assessment_coverage_pct}%)*",
            f"- **Estimated Remaining Effort:** {rm.remaining_estimated_hours} hrs (~{rm.estimated_days_required} days at {payload.user_profile.study_hours} hrs/day)",
            f"- **Timeline Feasibility:** {'Feasible' if rm.timeline_feasible else f'Tight — recommended {rm.recommended_duration_days} days'}",
            "",
            "| Priority | Skill | Category | Current | Target | Deficit | Est. Hours | Status |",
            "| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |",
        ]
    )

    skill_status_by_id = {s.id: s.status for s in payload.skill_list}
    for gap in payload.skill_gap_analysis.prioritized_gaps[:16]:
        status = skill_status_by_id.get(gap.skill_id, "pending").replace("_", " ").title()
        lines.append(
            f"| #{gap.priority_rank} | {gap.skill_name} | {gap.category.replace('_', ' ').title()} | "
            f"{gap.current_proficiency}% ({'Verified' if gap.proficiency_source == 'verified_assessment' else 'Self'}) | "
            f"{gap.required_proficiency}% | {gap.deficit}% | {gap.estimated_hours}h | {status} |"
        )
    lines.append("")

    lines.append("## Adaptive Learning Phases")
    for phase in payload.roadmap_phases:
        lines.extend(
            [
                f"### Phase {phase.phase_number}: {phase.title}",
                f"**Duration:** {phase.estimated_duration_days} days ({phase.estimated_hours} hrs) | **Status:** {phase.status.replace('_', ' ').title()}",
                "",
            ]
        )
        if phase.learning_objectives:
            lines.append("**Learning Objectives:**")
            lines.extend([f"- {obj}" for obj in phase.learning_objectives])
            lines.append("")
        if phase.daily_tasks:
            lines.extend(
                [
                    "| Day | Task | Type | Hours | Status |",
                    "| :---: | :--- | :--- | :---: | :--- |",
                ]
            )
            for t in phase.daily_tasks:
                lines.append(
                    f"| Day {t.day} | **{t.title}** — {t.description} | {t.task_type.title()} | {t.estimated_hours}h | "
                    f"{'Done' if t.completed else 'Pending'} |"
                )
            lines.append("")
        if phase.practical_assignments:
            lines.append("**Practical Assignments:**")
            lines.extend([f"- {a}" for a in phase.practical_assignments])
            lines.append("")
        if phase.completion_criteria:
            lines.append(f"**Completion Criteria:** {phase.completion_criteria}")
            lines.append("")

    if payload.source_references:
        lines.extend(
            [
                "## Grounded Source References",
                "| Source | Publisher | Region | Verified | Retrieved |",
                "| :--- | :--- | :--- | :---: | :--- |",
            ]
        )
        for src in payload.source_references:
            title_cell = f"[{src.title}]({src.url})" if src.url else src.title
            lines.append(
                f"| {title_cell} | {src.publisher or 'General'} | {src.geographical_applicability} | "
                f"{'Yes' if src.verified else 'Unverified AI Guidance'} | {src.retrieval_date} |"
            )
        lines.append("")

    lines.append(f"*{rm.disclaimer}*")
    return "\n".join(lines)
