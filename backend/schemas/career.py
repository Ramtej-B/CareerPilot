from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator, model_validator


SkillCategory = Literal[
    "foundation",
    "core_professional",
    "intermediate",
    "advanced",
    "specialization",
    "practical",
    "communication_soft",
    "industry_specific",
]

SkillVisualStatus = Literal[
    "completed",
    "in_progress",
    "recommended_next",
    "needs_improvement",
    "pending",
    "locked",
]

ImportanceLevel = Literal["critical", "high", "medium", "supporting"]
DifficultyLevel = Literal["beginner", "intermediate", "advanced", "expert"]
ProficiencySource = Literal["self_reported", "verified_assessment"]
CareerObjective = Literal[
    "employment",
    "freelancing",
    "research",
    "entrepreneurship",
    "personal_development",
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class UniversalCareerInput(BaseModel):
    career_goal: str = Field(..., min_length=2, max_length=300)
    education_level: str = Field(default="", max_length=120)
    educational_background: str = Field(default="", max_length=200)
    skills: list[str] = Field(default_factory=list)
    proficiency_level: str = Field(default="beginner", max_length=60)
    work_experience: str = Field(default="", max_length=300)
    target_country: str = Field(default="", max_length=100)
    preferred_industry: str = Field(default="", max_length=120)
    desired_specialization: str = Field(default="", max_length=150)
    study_hours: float = Field(default=2.0, gt=0, le=24)
    duration: int | None = Field(default=None, ge=1, le=1825)
    target_completion_date: str | None = Field(default=None)
    learning_budget: str = Field(default="", max_length=120)
    preferred_language: str = Field(default="English", max_length=60)
    learning_style: str = Field(default="Balanced", max_length=80)
    available_resources: str = Field(default="", max_length=250)
    career_objective: CareerObjective = Field(default="employment")
    rag_engine: Literal["chromadb", "faiss", "hybrid"] = Field(default="chromadb")

    @field_validator("career_goal", mode="before")
    @classmethod
    def clean_goal(cls, value: Any) -> str:
        if not isinstance(value, str):
            raise ValueError("Target career or skill must be a text string.")
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Target career or skill must be at least 2 characters.")
        return cleaned

    @field_validator("skills", mode="before")
    @classmethod
    def normalize_skills(cls, value: Any) -> list[str]:
        if value is None:
            return []
        raw_items: list[str]
        if isinstance(value, str):
            raw_items = value.split(",")
        elif isinstance(value, list):
            raw_items = [str(item) for item in value]
        else:
            raise ValueError("Skills must be a list of strings or comma-separated text.")

        seen: set[str] = set()
        cleaned: list[str] = []
        for item in raw_items:
            trimmed = item.strip()
            if not trimmed:
                continue
            key = trimmed.lower()
            if key not in seen:
                seen.add(key)
                cleaned.append(trimmed[:80])
        return cleaned[:40]

    @field_validator("career_objective", mode="before")
    @classmethod
    def normalize_objective(cls, value: Any) -> str:
        if not value:
            return "employment"
        normalized = str(value).strip().lower().replace(" ", "_").replace("-", "_")
        allowed = {
            "employment",
            "freelancing",
            "research",
            "entrepreneurship",
            "personal_development",
        }
        return normalized if normalized in allowed else "employment"

    @model_validator(mode="after")
    def resolve_duration(self) -> "UniversalCareerInput":
        if self.duration is None and self.target_completion_date:
            try:
                target_dt = date.fromisoformat(self.target_completion_date.strip())
                delta_days = (target_dt - date.today()).days
                if delta_days < 1:
                    raise ValueError(
                        "Target completion date must be at least 1 day in the future."
                    )
                self.duration = min(delta_days, 1825)
            except ValueError as exc:
                if "Target completion date" in str(exc):
                    raise
                raise ValueError(
                    "target_completion_date must use YYYY-MM-DD format."
                ) from exc
        if self.duration is None:
            self.duration = 30
        if not self.target_completion_date:
            target_dt = date.fromordinal(date.today().toordinal() + self.duration)
            self.target_completion_date = target_dt.isoformat()
        return self


class SourceReference(BaseModel):
    title: str
    url: str = ""
    publisher: str = ""
    publication_date: str = ""
    geographical_applicability: str = "Global"
    retrieval_date: str = Field(default_factory=lambda: date.today().isoformat())
    verified: bool = False
    snippet: str = ""
    engine: str = "chromadb"


class CareerProfile(BaseModel):
    title: str
    normalized_role: str
    domain: str
    is_regulated_profession: bool = False
    description: str
    roles_and_responsibilities: list[str] = Field(default_factory=list)
    educational_requirements: list[str] = Field(default_factory=list)
    eligibility_requirements: list[str] = Field(default_factory=list)
    mandatory_qualifications: list[str] = Field(default_factory=list)
    licensing_and_legal_notes: str = ""
    technical_tools: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    relevant_certifications: list[str] = Field(default_factory=list)
    practical_experience_requirements: list[str] = Field(default_factory=list)
    portfolio_requirements: list[str] = Field(default_factory=list)
    industry_expectations: list[str] = Field(default_factory=list)
    career_progression: list[str] = Field(default_factory=list)
    uncertainty_notes: list[str] = Field(default_factory=list)


class SkillNode(BaseModel):
    id: str
    name: str
    category: SkillCategory
    description: str
    importance: ImportanceLevel = "high"
    importance_weight: float = Field(default=0.75, ge=0.1, le=1.0)
    current_proficiency: int = Field(default=0, ge=0, le=100)
    proficiency_source: ProficiencySource = "self_reported"
    target_proficiency: int = Field(default=80, ge=10, le=100)
    difficulty_level: DifficultyLevel = "intermediate"
    prerequisite_ids: list[str] = Field(default_factory=list)
    estimated_hours: float = Field(default=12.0, ge=1.0, le=500.0)
    recommended_learning_method: str = ""
    practical_exercises: list[str] = Field(default_factory=list)
    assessment_criteria: str = ""
    career_relevance: str = ""
    status: SkillVisualStatus = "pending"


class SkillDependencyEdge(BaseModel):
    source: str
    target: str
    relationship: str = "prerequisite"


class SkillGapItem(BaseModel):
    skill_id: str
    skill_name: str
    category: SkillCategory
    importance: ImportanceLevel
    current_proficiency: int
    proficiency_source: ProficiencySource
    required_proficiency: int
    deficit: int
    priority_score: float
    priority_rank: int
    prerequisite_gaps: list[str] = Field(default_factory=list)
    estimated_hours: float
    is_missing: bool


class ReadinessMetrics(BaseModel):
    preparation_readiness_score: float = Field(ge=0.0, le=100.0)
    self_reported_coverage_pct: float = Field(ge=0.0, le=100.0)
    verified_assessment_coverage_pct: float = Field(ge=0.0, le=100.0)
    completed_tasks_pct: float = Field(ge=0.0, le=100.0)
    total_estimated_hours: float
    remaining_estimated_hours: float
    estimated_days_required: int
    available_days: int
    timeline_feasible: bool
    timeline_warning: str = ""
    recommended_duration_days: int
    estimated_completion_date: str
    disclaimer: str = (
        "Readiness metrics measure preparation progress against roadmap targets only; "
        "they do not guarantee professional licensing, qualification, or employment."
    )


class SkillGapAnalysis(BaseModel):
    total_skills: int
    missing_skills: list[str] = Field(default_factory=list)
    skill_deficits: dict[str, int] = Field(default_factory=dict)
    prioritized_gaps: list[SkillGapItem] = Field(default_factory=list)
    total_estimated_hours: float
    readiness_metrics: ReadinessMetrics


class DailyTask(BaseModel):
    id: str
    day: int = Field(ge=1)
    title: str
    description: str
    skill_ids: list[str] = Field(default_factory=list)
    estimated_hours: float = Field(default=1.0, ge=0.25, le=24.0)
    task_type: Literal["study", "practice", "project", "assessment", "review"] = "study"
    completed: bool = False


class WeeklyScheduleItem(BaseModel):
    week: int = Field(ge=1)
    focus: str
    total_hours: float
    skill_ids: list[str] = Field(default_factory=list)
    deliverable: str = ""


class LearningResource(BaseModel):
    title: str
    resource_type: Literal[
        "documentation", "course", "book", "video", "project", "standard", "guide"
    ] = "guide"
    provider: str = ""
    cost_tier: Literal["free", "freemium", "paid", "unknown"] = "free"
    url: str = ""
    verified: bool = False
    skill_ids: list[str] = Field(default_factory=list)
    notes: str = ""


class AssessmentItem(BaseModel):
    id: str
    title: str
    skill_id: str
    skill_name: str
    assessment_type: Literal["quiz", "practical"] = "quiz"
    question: str
    options: list[str] = Field(default_factory=list)
    correct_option_index: int | None = None
    explanation: str = ""
    rubric: list[str] = Field(default_factory=list)
    passed: bool | None = None
    last_score: float | None = None


class Milestone(BaseModel):
    id: str
    phase_id: str
    title: str
    criteria: str
    completed: bool = False


class RoadmapPhase(BaseModel):
    id: str
    phase_number: int
    title: str
    learning_objectives: list[str] = Field(default_factory=list)
    skill_ids: list[str] = Field(default_factory=list)
    topics: list[str] = Field(default_factory=list)
    estimated_duration_days: int = Field(default=7, ge=1)
    estimated_hours: float = Field(default=10.0, ge=1.0)
    weekly_schedule: list[WeeklyScheduleItem] = Field(default_factory=list)
    daily_tasks: list[DailyTask] = Field(default_factory=list)
    practical_assignments: list[str] = Field(default_factory=list)
    recommended_resources: list[LearningResource] = Field(default_factory=list)
    assessment_milestones: list[str] = Field(default_factory=list)
    expected_outcomes: list[str] = Field(default_factory=list)
    completion_criteria: str = ""
    status: SkillVisualStatus = "pending"


class AdaptationRecommendation(BaseModel):
    id: str
    trigger: str
    summary: str
    reason: str
    requires_user_approval: bool = False
    proposed_changes: dict[str, Any] = Field(default_factory=dict)
    impact_scope: list[str] = Field(default_factory=list)
    status: Literal["pending_approval", "applied", "dismissed"] = "pending_approval"
    created_at: str = Field(default_factory=utc_now_iso)


class AgentDecisionRecord(BaseModel):
    agent_name: str
    step: str
    summary: str
    deterministic: bool = False
    timestamp: str = Field(default_factory=utc_now_iso)


class CareerRoadmapPayload(BaseModel):
    roadmap_id: str
    version: int = 1
    status: str = "success"
    finish_reason: str = "stop"
    career_goal: str
    user_profile: UniversalCareerInput
    career_profile: CareerProfile
    skill_list: list[SkillNode]
    skill_dependencies: list[SkillDependencyEdge]
    skill_gap_analysis: SkillGapAnalysis
    roadmap_phases: list[RoadmapPhase]
    weekly_schedules: list[WeeklyScheduleItem]
    daily_tasks: list[DailyTask]
    learning_resources: list[LearningResource]
    assessments: list[AssessmentItem]
    milestones: list[Milestone]
    readiness_metrics: ReadinessMetrics
    assumptions: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    source_references: list[SourceReference] = Field(default_factory=list)
    adaptation_recommendations: list[AdaptationRecommendation] = Field(default_factory=list)
    agent_history: list[AgentDecisionRecord] = Field(default_factory=list)
    markdown_plan: str = ""
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)
