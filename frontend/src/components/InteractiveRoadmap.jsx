import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  GitBranch,
  History,
  Lock,
  Play,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'

const STATUS_STYLE = {
  completed: {
    label: 'Completed',
    badge: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
    node: 'border-emerald-500/50 bg-emerald-950/40 text-emerald-100',
    dot: 'bg-emerald-400',
  },
  in_progress: {
    label: 'In Progress',
    badge: 'border-blue-500/35 bg-blue-500/15 text-blue-300',
    node: 'border-blue-500/50 bg-blue-950/40 text-blue-100',
    dot: 'bg-blue-400',
  },
  recommended_next: {
    label: 'Recommended Next',
    badge: 'border-violet-500/35 bg-violet-500/15 text-violet-300',
    node: 'border-violet-500/50 bg-violet-950/40 text-violet-100',
    dot: 'bg-violet-400',
  },
  needs_improvement: {
    label: 'Needs Improvement',
    badge: 'border-orange-500/35 bg-orange-500/15 text-orange-300',
    node: 'border-orange-500/50 bg-orange-950/40 text-orange-100',
    dot: 'bg-orange-400',
  },
  pending: {
    label: 'Pending',
    badge: 'border-slate-700 bg-slate-800/80 text-slate-300',
    node: 'border-slate-700/80 bg-slate-900/75 text-slate-200',
    dot: 'bg-slate-400',
  },
  locked: {
    label: 'Prerequisite Locked',
    badge: 'border-slate-700/80 bg-slate-900/90 text-slate-400',
    node: 'border-slate-800 bg-slate-950/80 text-slate-400',
    dot: 'bg-slate-500',
  },
}

function SkillDetailPanel({ skill, allSkills, resources, onClose }) {
  if (!skill) return null
  const style = STATUS_STYLE[skill.status] || STATUS_STYLE.pending
  const prereqSkills = allSkills.filter((s) => skill.prerequisite_ids?.includes(s.id))
  const relatedResources = resources.filter((r) => r.skill_ids?.includes(skill.id))

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-800 bg-[#0b1120] shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div className="min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${style.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {style.label}
          </span>
          <h3 className="mt-2 text-lg font-semibold text-white">{skill.name}</h3>
          <p className="text-xs text-slate-400">
            {skill.category.replace('_', ' ')} • {skill.difficulty_level} • ~
            {skill.estimated_hours} hrs
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close skill panel"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Description & Career Relevance
          </p>
          <p className="mt-1.5 leading-relaxed text-slate-200">{skill.description}</p>
          {skill.career_relevance && (
            <p className="mt-2 text-xs text-violet-300">{skill.career_relevance}</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Current ({skill.proficiency_source === 'verified_assessment' ? 'Verified' : 'Self-Reported'})
            </span>
            <span className="font-semibold text-white">
              {skill.current_proficiency}% / {skill.target_proficiency}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500"
              style={{
                width: `${Math.min(100, Math.round((skill.current_proficiency / Math.max(skill.target_proficiency, 1)) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Prerequisites
          </p>
          {prereqSkills.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {prereqSkills.map((p) => (
                <span
                  key={p.id}
                  className={`rounded-md border px-2 py-1 text-xs ${STATUS_STYLE[p.status]?.badge || STATUS_STYLE.pending.badge}`}
                >
                  {p.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-400">No prerequisites — ready to start.</p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Recommended Method & Exercises
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {skill.recommended_learning_method}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
            {(skill.practical_exercises || []).map((ex) => (
              <li key={ex} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>{ex}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Assessment Criteria
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {skill.assessment_criteria}
          </p>
        </div>

        {relatedResources.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Linked Resources
            </p>
            <div className="mt-2 space-y-2">
              {relatedResources.map((res) => (
                <div
                  key={res.title}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-white">{res.title}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        res.verified
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {res.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block truncate text-blue-400 underline"
                    >
                      {res.url}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 p-4">
        <Link
          to="/skill-assessment"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:from-violet-500 hover:to-blue-500"
        >
          <Play className="h-3.5 w-3.5" />
          Verify Mastery in Skill Assessment
        </Link>
      </div>
    </div>
  )
}

export default function InteractiveRoadmap() {
  const {
    planResult,
    versions,
    isMutating,
    handleToggleTask,
    handleAdaptRoadmap,
    lastAdaptationNotice,
  } = useCareer()

  const [viewMode, setViewMode] = useState('vertical') // 'vertical' | 'horizontal' | 'graph' | 'calendar' | 'history'
  const [expandedPhases, setExpandedPhases] = useState({ phase_1: true })
  const [selectedSkill, setSelectedSkill] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [zoom, setZoom] = useState(1)

  const skills = useMemo(() => planResult?.skill_list || [], [planResult?.skill_list])
  const phases = planResult?.roadmap_phases || []
  const edges = useMemo(
    () => planResult?.skill_dependencies || [],
    [planResult?.skill_dependencies]
  )
  const tasks = planResult?.daily_tasks || []
  const weekly = planResult?.weekly_schedules || []
  const resources = planResult?.learning_resources || []
  const pendingProposals = (planResult?.adaptation_recommendations || []).filter(
    (r) => r.status === 'pending_approval'
  )

  const filteredSkills = useMemo(() => {
    if (statusFilter === 'all') return skills
    return skills.filter((s) => s.status === statusFilter)
  }, [skills, statusFilter])

  // Compute DAG column levels for interactive SVG graph
  const graphLayout = useMemo(() => {
    if (!skills.length) return { nodes: [], edges: [], width: 700, height: 320 }
    const levelMap = {}
    const byId = Object.fromEntries(skills.map((s) => [s.id, s]))

    const getLevel = (id, visited = new Set()) => {
      if (levelMap[id] !== undefined) return levelMap[id]
      if (visited.has(id)) return 0
      visited.add(id)
      const node = byId[id]
      if (!node || !node.prerequisite_ids?.length) {
        levelMap[id] = 0
        return 0
      }
      const lvl =
        1 +
        Math.max(
          ...node.prerequisite_ids.map((pid) => getLevel(pid, new Set(visited)))
        )
      levelMap[id] = lvl
      return lvl
    }

    skills.forEach((s) => getLevel(s.id))
    const columns = {}
    skills.forEach((s) => {
      const lvl = levelMap[s.id] || 0
      if (!columns[lvl]) columns[lvl] = []
      columns[lvl].push(s)
    })

    const colWidth = 230
    const rowHeight = 96
    const positions = {}
    let maxRows = 1
    Object.entries(columns).forEach(([lvlStr, colSkills]) => {
      const lvl = Number(lvlStr)
      maxRows = Math.max(maxRows, colSkills.length)
      colSkills.forEach((s, idx) => {
        positions[s.id] = {
          x: 24 + lvl * colWidth,
          y: 24 + idx * rowHeight,
          skill: s,
        }
      })
    })

    const maxCol = Math.max(...Object.keys(columns).map(Number), 0)
    return {
      nodes: Object.values(positions),
      positions,
      edges,
      width: Math.max(680, (maxCol + 1) * colWidth + 40),
      height: Math.max(320, maxRows * rowHeight + 40),
    }
  }, [skills, edges])

  if (!planResult) return null

  const togglePhase = (phaseId) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }))
  }

  return (
    <div className="space-y-5">
      {/* Status Legend & Adaptation Notice */}
      {lastAdaptationNotice && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-200">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-400" />
          <span>{lastAdaptationNotice}</span>
        </div>
      )}

      {/* Pending Major Adaptation Proposals Requiring Approval */}
      {pendingProposals.map((prop) => (
        <div
          key={prop.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="text-sm font-semibold text-amber-100">
                Approval Requested: {prop.summary}
              </p>
              <p className="mt-0.5 text-xs text-amber-200/85">{prop.reason}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                handleAdaptRoadmap({ approve_proposal_id: prop.id })
              }
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              Approve & Adapt
            </button>
            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                handleAdaptRoadmap({ dismiss_proposal_id: prop.id })
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-60"
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}

      {/* View Switcher & Visual Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'vertical', label: 'Vertical Phases', icon: ChevronDown },
            { id: 'horizontal', label: 'Horizontal Timeline', icon: ChevronRight },
            { id: 'graph', label: 'Skill Dependency Graph', icon: GitBranch },
            { id: 'calendar', label: 'Weekly & Daily Tasks', icon: Calendar },
            { id: 'history', label: `History (${versions.length || 1})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={[
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'bg-gradient-to-r from-violet-600/25 to-blue-600/25 text-white ring-1 ring-violet-500/40'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200',
                ].join(' ')}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Completed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-400" /> In Progress
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-violet-400" /> Next
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-orange-400" /> Needs Work
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-500" /> Locked/Pending
          </span>
        </div>
      </div>

      {/* VERTICAL PHASES VIEW */}
      {viewMode === 'vertical' && (
        <div className="space-y-4">
          {phases.map((phase) => {
            const isOpen = Boolean(expandedPhases[phase.id])
            const pStyle = STATUS_STYLE[phase.status] || STATUS_STYLE.pending
            const phaseSkills = skills.filter((s) => phase.skill_ids?.includes(s.id))

            return (
              <div
                key={phase.id}
                className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1120]/90"
              >
                <button
                  type="button"
                  onClick={() => togglePhase(phase.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                        Phase {phase.phase_number}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${pStyle.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${pStyle.dot}`} />
                        {pStyle.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        {phase.estimated_duration_days} days • {phase.estimated_hours} hrs
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-white">
                      {phase.title}
                    </h3>
                  </div>

                  {isOpen ? (
                    <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-5 border-t border-slate-800/80 p-5">
                    {phase.learning_objectives?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Learning Objectives
                        </p>
                        <ul className="mt-2 grid gap-1.5 text-xs text-slate-300 sm:grid-cols-2">
                          {phase.learning_objectives.map((obj) => (
                            <li key={obj} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Phase Skill Nodes */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Skills in This Phase (Click any node to inspect)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {phaseSkills.map((sk) => {
                          const sStyle = STATUS_STYLE[sk.status] || STATUS_STYLE.pending
                          return (
                            <button
                              key={sk.id}
                              type="button"
                              onClick={() => setSelectedSkill(sk)}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-transform hover:-translate-y-0.5 ${sStyle.node}`}
                            >
                              {sk.status === 'locked' ? (
                                <Lock className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <span className={`h-2 w-2 rounded-full ${sStyle.dot}`} />
                              )}
                              <span>{sk.name}</span>
                              <span className="text-[10px] opacity-75">
                                {sk.current_proficiency}%
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Interactive Daily Tasks */}
                    {phase.daily_tasks?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Interactive Daily Tasks
                        </p>
                        <div className="mt-2 space-y-2">
                          {phase.daily_tasks.map((task) => (
                            <label
                              key={task.id}
                              className={[
                                'flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors',
                                task.completed
                                  ? 'border-emerald-500/30 bg-emerald-950/20 text-slate-300'
                                  : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-slate-700',
                              ].join(' ')}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(task.completed)}
                                disabled={isMutating}
                                onChange={(e) =>
                                  handleToggleTask(task.id, e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-violet-500"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span
                                    className={`font-medium ${
                                      task.completed ? 'line-through text-slate-400' : 'text-white'
                                    }`}
                                  >
                                    Day {task.day}: {task.title}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                    <Clock className="h-3 w-3" />
                                    {task.estimated_hours}h • {task.task_type}
                                  </span>
                                </div>
                                <p className="mt-1 text-slate-400">{task.description}</p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {phase.practical_assignments?.length > 0 && (
                      <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3.5 text-xs">
                        <p className="font-semibold text-slate-200">
                          Practical Assignments & Completion Criteria
                        </p>
                        <ul className="mt-1.5 space-y-1 text-slate-400">
                          {phase.practical_assignments.map((a) => (
                            <li key={a}>• {a}</li>
                          ))}
                        </ul>
                        {phase.completion_criteria && (
                          <p className="mt-2 text-emerald-300/90">
                            Criteria: {phase.completion_criteria}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* HORIZONTAL TIMELINE VIEW */}
      {viewMode === 'horizontal' && (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-4">
            {phases.map((phase) => {
              const pStyle = STATUS_STYLE[phase.status] || STATUS_STYLE.pending
              const phaseSkills = skills.filter((s) => phase.skill_ids?.includes(s.id))
              return (
                <div
                  key={phase.id}
                  className="w-80 shrink-0 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-violet-300">
                      Phase {phase.phase_number}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${pStyle.badge}`}
                    >
                      {pStyle.label}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-white">
                    {phase.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {phase.estimated_duration_days} days • {phase.estimated_hours} hrs
                  </p>

                  <div className="mt-4 space-y-1.5">
                    {phaseSkills.map((sk) => (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => setSelectedSkill(sk)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${STATUS_STYLE[sk.status]?.node || STATUS_STYLE.pending.node}`}
                      >
                        <span className="truncate font-medium">{sk.name}</span>
                        <span className="ml-2 text-[11px] opacity-80">
                          {sk.current_proficiency}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* SKILL DEPENDENCY GRAPH VIEW */}
      {viewMode === 'graph' && (
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="all">All Statuses ({skills.length})</option>
                <option value="completed">Completed</option>
                <option value="in_progress">In Progress</option>
                <option value="recommended_next">Recommended Next</option>
                <option value="needs_improvement">Needs Improvement</option>
                <option value="locked">Prerequisite Locked</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
                title="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[44px] text-center text-xs text-slate-400">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
                title="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-auto rounded-xl border border-slate-800/80 bg-[#060a14] p-4">
            <div
              className="relative origin-top-left transition-transform"
              style={{
                width: graphLayout.width,
                height: graphLayout.height,
                transform: `scale(${zoom})`,
              }}
            >
              <svg
                width={graphLayout.width}
                height={graphLayout.height}
                className="pointer-events-none absolute inset-0"
              >
                {graphLayout.edges.map((edge, idx) => {
                  const from = graphLayout.positions[edge.source]
                  const to = graphLayout.positions[edge.target]
                  if (!from || !to) return null
                  const x1 = from.x + 190
                  const y1 = from.y + 34
                  const x2 = to.x
                  const y2 = to.y + 34
                  const mx = (x1 + x2) / 2
                  return (
                    <path
                      key={`${edge.source}-${edge.target}-${idx}`}
                      d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke="rgba(139, 92, 246, 0.45)"
                      strokeWidth="2"
                    />
                  )
                })}
              </svg>

              {graphLayout.nodes.map(({ x, y, skill }) => {
                const isVisible =
                  statusFilter === 'all' ||
                  filteredSkills.some((fs) => fs.id === skill.id)
                const sStyle = STATUS_STYLE[skill.status] || STATUS_STYLE.pending
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => setSelectedSkill(skill)}
                    style={{ left: x, top: y, width: 190 }}
                    className={[
                      'absolute rounded-xl border p-2.5 text-left shadow-lg transition-all hover:scale-[1.02]',
                      sStyle.node,
                      isVisible ? 'opacity-100' : 'opacity-25',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`h-2 w-2 rounded-full ${sStyle.dot}`} />
                      <span className="text-[10px] opacity-75">
                        {skill.current_proficiency}% / {skill.target_proficiency}%
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold">
                      {skill.name}
                    </p>
                    <p className="truncate text-[10px] opacity-75">
                      {skill.category.replace('_', ' ')}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* WEEKLY & DAILY CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <h3 className="text-sm font-semibold text-white">Weekly Schedule</h3>
            {weekly.map((w) => (
              <div
                key={w.week}
                className="rounded-xl border border-slate-800/90 bg-[#0b1120]/90 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-violet-300">Week {w.week}</span>
                  <span className="text-slate-400">{w.total_hours} hrs</span>
                </div>
                <p className="mt-1 font-medium text-white">{w.focus}</p>
                {w.deliverable && (
                  <p className="mt-1 text-slate-400">Deliverable: {w.deliverable}</p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            <h3 className="text-sm font-semibold text-white">Daily Task Checklist</h3>
            {tasks.map((task) => (
              <label
                key={task.id}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800/90 bg-[#0b1120]/90 p-3.5 text-xs"
              >
                <input
                  type="checkbox"
                  checked={Boolean(task.completed)}
                  disabled={isMutating}
                  onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-violet-500"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-semibold ${
                        task.completed ? 'line-through text-slate-500' : 'text-white'
                      }`}
                    >
                      Day {task.day}: {task.title}
                    </span>
                    <span className="text-slate-400">{task.estimated_hours}h</span>
                  </div>
                  <p className="mt-1 text-slate-400">{task.description}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* REVISION HISTORY VIEW */}
      {viewMode === 'history' && (
        <div className="space-y-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
          <h3 className="text-sm font-semibold text-white">
            Roadmap Revision & Agent Decision History
          </h3>
          {versions.length > 0 ? (
            <div className="space-y-2.5">
              {versions.map((ver) => (
                <div
                  key={ver.version}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-violet-500/15 px-2 py-0.5 font-semibold text-violet-300">
                        v{ver.version}
                      </span>
                      <span className="text-slate-400">
                        {new Date(ver.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-slate-200">{ver.adaptation_reason}</p>
                  </div>
                  <span className="shrink-0 font-semibold text-emerald-300">
                    {ver.readiness_score}% ready
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Version v{planResult.version || 1} active. Complete tasks, submit assessments, or request adaptations to record version history.
            </p>
          )}

          {planResult.agent_history?.length > 0 && (
            <div className="pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                LangGraph Agent Execution Trace
              </p>
              <div className="space-y-1.5">
                {planResult.agent_history.map((rec, idx) => (
                  <div
                    key={`${rec.agent_name}-${idx}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-[11px]"
                  >
                    <div>
                      <span className="font-semibold text-blue-300">
                        {rec.agent_name}
                      </span>
                      <span className="mx-1.5 text-slate-600">•</span>
                      <span className="text-slate-300">{rec.summary}</span>
                    </div>
                    <span className="shrink-0 text-slate-500">
                      {rec.deterministic ? 'Deterministic' : 'Groq AI'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <SkillDetailPanel
        skill={selectedSkill}
        allSkills={skills}
        resources={resources}
        onClose={() => setSelectedSkill(null)}
      />
    </div>
  )
}
