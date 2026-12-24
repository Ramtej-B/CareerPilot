import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  GitBranch,
  History,
  Lock,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { useTheme } from '../context/ThemeContext'
import { Badge, Button, Card, NotificationBanner, ProgressBar } from './ui'

const STATUS_META = {
  completed: {
    label: 'Completed',
    tone: 'green',
    node: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/45 dark:bg-emerald-500/12 dark:text-emerald-100',
    dot: 'bg-emerald-500',
  },
  in_progress: {
    label: 'In Progress',
    tone: 'indigo',
    node: 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-500/45 dark:bg-indigo-500/15 dark:text-indigo-100',
    dot: 'bg-indigo-500',
  },
  recommended_next: {
    label: 'Recommended Next',
    tone: 'indigo',
    node: 'border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-500/45 dark:bg-violet-500/15 dark:text-violet-100',
    dot: 'bg-violet-500',
  },
  needs_improvement: {
    label: 'Needs Attention',
    tone: 'amber',
    node: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/45 dark:bg-amber-500/12 dark:text-amber-100',
    dot: 'bg-amber-500',
  },
  pending: {
    label: 'Not Started',
    tone: 'neutral',
    node: 'border-gray-200 bg-white text-gray-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
    dot: 'bg-gray-400 dark:bg-slate-500',
  },
  locked: {
    label: 'Prerequisite Required',
    tone: 'neutral',
    node: 'border-gray-200 bg-gray-100 text-gray-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400',
    dot: 'bg-gray-400 dark:bg-slate-600',
  },
}

function SkillDetailDrawer({ skill, allSkills, resources, onClose }) {
  if (!skill) return null
  const meta = STATUS_META[skill.status] || STATUS_META.pending
  const prereqs = allSkills.filter((s) => skill.prerequisite_ids?.includes(s.id))
  const related = resources.filter((r) => r.skill_ids?.includes(skill.id))
  const progressPct = Math.min(
    100,
    Math.round((skill.current_proficiency / Math.max(skill.target_proficiency, 1)) * 100)
  )

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={skill.name}>
      <div
        className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs dark:bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <h3 className="mt-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
              {skill.name}
            </h3>
            <p className="text-xs capitalize text-gray-500 dark:text-slate-400">
              {skill.category?.replace(/_/g, ' ')} • {skill.difficulty_level} • ~{skill.estimated_hours} hrs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close skill details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Overview
            </p>
            <p className="mt-1.5 leading-relaxed text-gray-700 dark:text-slate-300">
              {skill.description}
            </p>
            {skill.career_relevance && (
              <p className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {skill.career_relevance}
              </p>
            )}
          </div>

          <div className="cp-surface-muted rounded-xl p-3.5">
            <ProgressBar
              value={progressPct}
              tone="indigo"
              label={`Progress (${skill.current_proficiency}% / ${skill.target_proficiency}%)`}
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Prerequisites
            </p>
            {prereqs.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {prereqs.map((p) => (
                  <Badge key={p.id} tone={(STATUS_META[p.status] || STATUS_META.pending).tone}>
                    {p.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                No prerequisites — you can start this anytime.
              </p>
            )}
          </div>

          {(skill.recommended_learning_method || skill.practical_exercises?.length > 0) && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                How to practice
              </p>
              {skill.recommended_learning_method && (
                <p className="mt-1 text-xs text-gray-700 dark:text-slate-300">
                  {skill.recommended_learning_method}
                </p>
              )}
              {skill.practical_exercises?.length > 0 && (
                <ul className="mt-2 space-y-1.5 text-xs text-gray-700 dark:text-slate-300">
                  {skill.practical_exercises.map((ex) => (
                    <li key={ex} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {skill.assessment_criteria && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                How you&apos;ll know you&apos;re ready
              </p>
              <p className="mt-1 text-xs leading-relaxed text-gray-700 dark:text-slate-300">
                {skill.assessment_criteria}
              </p>
            </div>
          )}

          {related.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                Helpful Resources
              </p>
              <div className="mt-2 space-y-2">
                {related.map((res) => (
                  <div
                    key={res.title}
                    className="cp-surface-muted rounded-xl p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {res.title}
                      </span>
                      {res.cost_tier && <Badge tone="neutral">{res.cost_tier}</Badge>}
                    </div>
                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block truncate text-indigo-600 underline dark:text-indigo-400"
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

        <div className="border-t border-gray-200 p-4 dark:border-slate-800">
          <Link
            to="/skill-assessment"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Play className="h-4 w-4" />
            Take Skill Check
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function InteractiveRoadmap() {
  const { isDark } = useTheme()
  const {
    planResult,
    versions,
    isMutating,
    handleToggleTask,
    handleAdaptRoadmap,
    lastAdaptationNotice,
  } = useCareer()

  const [viewMode, setViewMode] = useState('phases')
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

  const graphLayout = useMemo(() => {
    if (!skills.length) return { nodes: [], positions: {}, edges: [], width: 680, height: 300 }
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
      const lvl = 1 + Math.max(...node.prerequisite_ids.map((pid) => getLevel(pid, new Set(visited))))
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
        positions[s.id] = { x: 24 + lvl * colWidth, y: 24 + idx * rowHeight, skill: s }
      })
    })

    const maxCol = Math.max(...Object.keys(columns).map(Number), 0)
    return {
      nodes: Object.values(positions),
      positions,
      edges,
      width: Math.max(680, (maxCol + 1) * colWidth + 40),
      height: Math.max(300, maxRows * rowHeight + 40),
    }
  }, [skills, edges])

  if (!planResult) return null

  const togglePhase = (phaseId) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }))
  }

  return (
    <div className="space-y-5">
      {lastAdaptationNotice && (
        <NotificationBanner tone="info">{lastAdaptationNotice}</NotificationBanner>
      )}

      {pendingProposals.map((prop) => (
        <NotificationBanner key={prop.id} tone="warning" title={`Suggested update: ${prop.summary}`}>
          <p>{prop.reason}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="amber"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ approve_proposal_id: prop.id })}
            >
              Approve Update
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ dismiss_proposal_id: prop.id })}
            >
              Dismiss
            </Button>
          </div>
        </NotificationBanner>
      ))}

      {/* View Switcher & Legend */}
      <Card padding="p-3.5" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'phases', label: 'Learning Phases', icon: ChevronDown },
            { id: 'timeline', label: 'Timeline', icon: ChevronRight },
            { id: 'graph', label: 'Skill Map', icon: GitBranch },
            { id: 'calendar', label: 'Schedule', icon: Calendar },
            { id: 'history', label: `Updates (${versions.length || 1})`, icon: History },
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
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                ].join(' ')}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-500" /> In Progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Needs Attention
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gray-400 dark:bg-slate-500" /> Not Started
          </span>
        </div>
      </Card>

      {/* LEARNING PHASES */}
      {viewMode === 'phases' && (
        <div className="space-y-4">
          {phases.map((phase) => {
            const isOpen = Boolean(expandedPhases[phase.id])
            const pMeta = STATUS_META[phase.status] || STATUS_META.pending
            const phaseSkills = skills.filter((s) => phase.skill_ids?.includes(s.id))

            return (
              <Card key={phase.id} padding="p-0" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => togglePhase(phase.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-gray-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-slate-800 dark:text-slate-300">
                        Phase {phase.phase_number}
                      </span>
                      <Badge tone={pMeta.tone}>{pMeta.label}</Badge>
                      <span className="text-xs text-gray-500 dark:text-slate-400">
                        {phase.estimated_duration_days} days • {phase.estimated_hours} hrs
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-gray-900 dark:text-gray-100">
                      {phase.title}
                    </h3>
                  </div>

                  {isOpen ? (
                    <ChevronDown className="h-5 w-5 shrink-0 text-gray-400" />
                  ) : (
                    <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-5 border-t border-gray-100 p-5 dark:border-slate-800">
                    {phase.learning_objectives?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          What you&apos;ll learn
                        </p>
                        <ul className="mt-2 grid gap-1.5 text-sm text-gray-700 sm:grid-cols-2 dark:text-slate-300">
                          {phase.learning_objectives.map((obj) => (
                            <li key={obj} className="flex items-start gap-2">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                        Skills in this phase (click any skill for details)
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {phaseSkills.map((sk) => {
                          const sMeta = STATUS_META[sk.status] || STATUS_META.pending
                          return (
                            <button
                              key={sk.id}
                              type="button"
                              onClick={() => setSelectedSkill(sk)}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-transform hover:-translate-y-0.5 ${sMeta.node}`}
                            >
                              {sk.status === 'locked' ? (
                                <Lock className="h-3.5 w-3.5 opacity-70" />
                              ) : (
                                <span className={`h-2 w-2 rounded-full ${sMeta.dot}`} />
                              )}
                              <span>{sk.name}</span>
                              <span className="text-[11px] opacity-75">
                                {sk.current_proficiency}%
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {phase.daily_tasks?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Practice & Study Activities
                        </p>
                        <div className="mt-2.5 space-y-2">
                          {phase.daily_tasks.map((task) => (
                            <label
                              key={task.id}
                              className={[
                                'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs transition-colors',
                                task.completed
                                  ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/10'
                                  : 'border-gray-200 bg-gray-50/50 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/50',
                              ].join(' ')}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(task.completed)}
                                disabled={isMutating}
                                onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded accent-indigo-600"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span
                                    className={`text-sm font-medium ${
                                      task.completed
                                        ? 'text-gray-500 line-through dark:text-slate-400'
                                        : 'text-gray-900 dark:text-gray-100'
                                    }`}
                                  >
                                    Day {task.day}: {task.title}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-gray-500 dark:text-slate-400">
                                    <Clock className="h-3.5 w-3.5" />
                                    {task.estimated_hours}h
                                  </span>
                                </div>
                                <p className="mt-1 text-gray-600 dark:text-slate-400">
                                  {task.description}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {phase.practical_assignments?.length > 0 && (
                      <div className="cp-surface-muted rounded-xl p-4 text-xs">
                        <p className="font-semibold text-gray-900 dark:text-gray-100">
                          Hands-on assignments & milestones
                        </p>
                        <ul className="mt-1.5 space-y-1 text-gray-600 dark:text-slate-400">
                          {phase.practical_assignments.map((a) => (
                            <li key={a}>• {a}</li>
                          ))}
                        </ul>
                        {phase.completion_criteria && (
                          <p className="mt-2 font-medium text-emerald-700 dark:text-emerald-300">
                            Ready to move on when: {phase.completion_criteria}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* TIMELINE */}
      {viewMode === 'timeline' && (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-4">
            {phases.map((phase) => {
              const pMeta = STATUS_META[phase.status] || STATUS_META.pending
              const phaseSkills = skills.filter((s) => phase.skill_ids?.includes(s.id))
              return (
                <Card key={phase.id} className="w-80 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      Phase {phase.phase_number}
                    </span>
                    <Badge tone={pMeta.tone}>{pMeta.label}</Badge>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                    {phase.title}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                    {phase.estimated_duration_days} days • {phase.estimated_hours} hrs
                  </p>
                  <div className="mt-4 space-y-2">
                    {phaseSkills.map((sk) => (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => setSelectedSkill(sk)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                          (STATUS_META[sk.status] || STATUS_META.pending).node
                        }`}
                      >
                        <span className="truncate">{sk.name}</span>
                        <span className="ml-2 opacity-75">{sk.current_proficiency}%</span>
                      </button>
                    ))}
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* SKILL DEPENDENCY MAP */}
      {viewMode === 'graph' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter skills by status"
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="all">All skills ({skills.length})</option>
                <option value="completed">Completed</option>
                <option value="in_progress">In progress</option>
                <option value="recommended_next">Recommended next</option>
                <option value="needs_improvement">Needs attention</option>
                <option value="locked">Prerequisite required</option>
                <option value="pending">Not started</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
              <span className="min-w-[44px] text-center text-xs text-gray-500 dark:text-slate-400">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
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
                  const fromId = edge.source || edge.from_skill_id
                  const toId = edge.target || edge.to_skill_id
                  const from = graphLayout.positions[fromId]
                  const to = graphLayout.positions[toId]
                  if (!from || !to) return null
                  const x1 = from.x + 190
                  const y1 = from.y + 34
                  const x2 = to.x
                  const y2 = to.y + 34
                  const mx = (x1 + x2) / 2
                  return (
                    <path
                      key={`${fromId}-${toId}-${idx}`}
                      d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={isDark ? 'rgba(129, 140, 248, 0.45)' : 'rgba(79, 70, 229, 0.35)'}
                      strokeWidth="2"
                    />
                  )
                })}
              </svg>

              {graphLayout.nodes.map(({ x, y, skill }) => {
                const isVisible =
                  statusFilter === 'all' || filteredSkills.some((fs) => fs.id === skill.id)
                const sMeta = STATUS_META[skill.status] || STATUS_META.pending
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => setSelectedSkill(skill)}
                    style={{ left: x, top: y, width: 190 }}
                    className={[
                      'absolute rounded-xl border p-2.5 text-left shadow-sm transition-all hover:scale-[1.02]',
                      sMeta.node,
                      isVisible ? 'opacity-100' : 'opacity-25',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`h-2 w-2 rounded-full ${sMeta.dot}`} />
                      <span className="text-[10px] opacity-75">
                        {skill.current_proficiency}% / {skill.target_proficiency}%
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold">{skill.name}</p>
                    <p className="truncate text-[10px] capitalize opacity-75">
                      {skill.category?.replace(/_/g, ' ')}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        </Card>
      )}

      {/* SCHEDULE */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Weekly Focus
            </h3>
            {weekly.map((w) => (
              <Card key={w.week} padding="p-4" className="text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Week {w.week}
                  </span>
                  <span className="text-gray-500 dark:text-slate-400">{w.total_hours} hrs</span>
                </div>
                <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                  {w.focus}
                </p>
                {w.deliverable && (
                  <p className="mt-1 text-gray-600 dark:text-slate-400">Goal: {w.deliverable}</p>
                )}
              </Card>
            ))}
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Daily Checklist
            </h3>
            {tasks.map((task) => (
              <Card key={task.id} padding="p-3.5">
                <label className="flex cursor-pointer items-start gap-3 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(task.completed)}
                    disabled={isMutating}
                    onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-indigo-600"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'text-gray-500 line-through dark:text-slate-400'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        Day {task.day}: {task.title}
                      </span>
                      <span className="text-gray-500 dark:text-slate-400">
                        {task.estimated_hours}h
                      </span>
                    </div>
                    <p className="mt-1 text-gray-600 dark:text-slate-400">{task.description}</p>
                  </div>
                </label>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* UPDATES */}
      {viewMode === 'history' && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Plan Update History
          </h3>
          {versions.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Your roadmap updates will appear here whenever your plan adapts.
            </p>
          ) : (
            versions.map((v) => (
              <div key={v.version} className="cp-surface-muted rounded-xl p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="indigo">Update {v.version}</Badge>
                  {v.created_at && (
                    <span className="text-gray-500 dark:text-slate-400">
                      {String(v.created_at).slice(0, 10)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-gray-800 dark:text-slate-200">
                  {v.adaptation_reason || v.reason || 'Plan updated'}
                </p>
              </div>
            ))
          )}
        </Card>
      )}

      <SkillDetailDrawer
        skill={selectedSkill}
        allSkills={skills}
        resources={resources}
        onClose={() => setSelectedSkill(null)}
      />
    </div>
  )
}
