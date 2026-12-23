import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FolderOpen,
  Layers,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react'
import CareerForm from '../components/CareerForm'
import PlanViewer from '../components/PlanViewer'
import { useCareer } from '../context/CareerContext'
import { parseSkillsInput } from '../services/api'

function buildStudyScheduleData(studyHours, duration) {
  const hours = Number(studyHours)
  const days = Number(duration)

  if (
    !Number.isFinite(hours) ||
    hours <= 0 ||
    hours > 24 ||
    !Number.isFinite(days) ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 1825
  ) {
    return []
  }

  const chunkDays = days > 84 ? 30 : 7
  const labelPrefix = days > 84 ? 'Month' : 'Week'
  const buckets = []
  let remaining = days
  let index = 1

  while (remaining > 0 && buckets.length < 16) {
    const activeDays = Math.min(chunkDays, remaining)
    buckets.push({
      period: `${labelPrefix} ${index}`,
      hours: Number((activeDays * hours).toFixed(1)),
      days: activeDays,
    })
    remaining -= activeDays
    index += 1
  }

  return buckets
}

function StudyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="rounded-xl border border-slate-700/90 bg-[#0b1120] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      <p className="mt-1 text-violet-300">
        Planned study: <span className="font-semibold text-white">{point.hours} hrs</span>
      </p>
      <p className="text-slate-400">
        {point.days} {point.days === 1 ? 'day' : 'days'}
      </p>
    </div>
  )
}

export default function Dashboard() {
  const {
    formValues,
    planResult,
    savedRoadmaps,
    isGenerating,
    isMutating,
    generationError,
    backendStatus,
    loadRoadmapById,
    clearPlan,
  } = useCareer()

  const activeSkills = useMemo(
    () => parseSkillsInput(formValues.skillsInput),
    [formValues.skillsInput]
  )

  const scheduleData = useMemo(
    () => buildStudyScheduleData(formValues.studyHours, formValues.duration),
    [formValues.studyHours, formValues.duration]
  )

  const totalPlannedHours = useMemo(() => {
    const hours = Number(formValues.studyHours)
    const days = Number(formValues.duration)
    if (
      !Number.isFinite(hours) ||
      hours <= 0 ||
      hours > 24 ||
      !Number.isFinite(days) ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 1825
    ) {
      return null
    }
    return Number((hours * days).toFixed(1))
  }, [formValues.studyHours, formValues.duration])

  const readiness = planResult?.readiness_metrics
  const careerProfile = planResult?.career_profile

  return (
    <div className="space-y-6">
      {/* Friendly Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-teal-500/20 bg-gradient-to-br from-teal-500/15 via-sky-500/10 to-amber-500/10 p-6 shadow-xl shadow-black/20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-200">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              <span>Your Personal Career Guide</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Welcome back! Ready to build your roadmap?
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Set your target role, share your current skills, and get a friendly, step-by-step study plan tailored to your daily schedule.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-md shadow-teal-500/20 transition hover:bg-teal-400"
            >
              <span>View Roadmap</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/ai-mentor"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
            >
              <span>Ask AI Mentor</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Saved Roadmaps Switcher */}
      {savedRoadmaps.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#0d1526]/85 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <FolderOpen className="h-4 w-4 text-teal-400" />
            <span>Saved Roadmaps ({savedRoadmaps.length}):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedRoadmaps.slice(0, 5).map((item) => {
              const isCurrent = planResult?.roadmap_id === item.roadmap_id
              return (
                <button
                  key={item.roadmap_id}
                  type="button"
                  disabled={isMutating || isGenerating}
                  onClick={() => loadRoadmapById(item.roadmap_id)}
                  className={[
                    'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                    isCurrent
                      ? 'border-teal-500/50 bg-teal-500/15 text-teal-200'
                      : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white',
                  ].join(' ')}
                >
                  {item.career_goal} (v{item.version})
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-teal-500/20 bg-[#0d1526]/90 p-4 shadow-lg shadow-black/20 transition hover:border-teal-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Your Goal</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-400">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 truncate text-base font-semibold text-white">
            {planResult?.career_goal || formValues.careerGoal.trim() || 'Pick a career goal'}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {careerProfile?.domain || 'Any field or industry'}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-500/20 bg-[#0d1526]/90 p-4 shadow-lg shadow-black/20 transition hover:border-sky-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Readiness Score
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-base font-semibold text-white">
            {readiness
              ? `${readiness.preparation_readiness_score}%`
              : `${activeSkills.length} skills added`}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {readiness
              ? `Self: ${readiness.self_reported_coverage_pct}% • Verified: ${readiness.verified_assessment_coverage_pct}%`
              : 'Updates once your plan is ready'}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-[#0d1526]/90 p-4 shadow-lg shadow-black/20 transition hover:border-amber-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Study Plan</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-base font-semibold text-white">
            {totalPlannedHours !== null ? `${totalPlannedHours} total hrs` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {readiness
              ? `Est. effort needed: ${readiness.remaining_estimated_hours} hrs`
              : `${formValues.studyHours} hrs/day × ${formValues.duration} days`}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-[#0d1526]/90 p-4 shadow-lg shadow-black/20 transition hover:border-emerald-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Assistant Status</span>
            <span
              className={[
                'flex h-8 w-8 items-center justify-center rounded-lg',
                backendStatus.state === 'connected'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400',
              ].join(' ')}
            >
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-base font-semibold text-white">
            {backendStatus.state === 'connected' ? 'Connected & Ready' : 'Offline'}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {backendStatus.details?.models?.reasoning || backendStatus.apiUrl}
          </p>
        </div>
      </div>

      {/* Regulated Profession / Timeline Warnings */}
      {planResult?.warnings?.length > 0 && (
        <div className="space-y-2">
          {planResult.warnings.map((w) => (
            <div
              key={w}
              className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <CareerForm />

          {/* Planned Study Capacity Chart */}
          <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 shadow-xl shadow-black/30">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Planned Study Capacity
                </h3>
                <p className="text-xs text-slate-400">
                  Projected hours per period from your input schedule
                </p>
              </div>
              {totalPlannedHours !== null && (
                <span className="rounded-lg border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-300">
                  {totalPlannedHours} hrs
                </span>
              )}
            </div>

            {scheduleData.length > 0 ? (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={scheduleData}
                    margin={{ top: 6, right: 6, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="cpBarGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.75} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(148, 163, 184, 0.12)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit="h"
                    />
                    <Tooltip
                      content={<StudyTooltip />}
                      cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                    />
                    <Bar
                      dataKey="hours"
                      fill="url(#cpBarGradient)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 text-center text-xs text-slate-500">
                Enter valid daily study hours and duration to preview your study distribution.
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6 lg:col-span-7">
          {/* Career Intelligence Snapshot */}
          {careerProfile && !isGenerating && (
            <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 shadow-xl shadow-black/30">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
                    Career Intelligence Engine
                  </span>
                  <h3 className="text-base font-semibold text-white">
                    {careerProfile.title} — Requirements & Licensing
                  </h3>
                </div>
                <Link
                  to="/roadmap"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/20 px-3 py-1.5 text-xs font-medium text-violet-200 ring-1 ring-violet-500/30 hover:bg-violet-600/30"
                >
                  Open Interactive Graph
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {careerProfile.description}
              </p>

              {(careerProfile.is_regulated_profession ||
                careerProfile.mandatory_qualifications?.length > 0) && (
                <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-100">
                    <ShieldAlert className="h-4 w-4 text-amber-400" />
                    Mandatory Qualifications / Licensing Distinction
                  </div>
                  {careerProfile.licensing_and_legal_notes && (
                    <p className="mt-1 text-amber-200/90">
                      {careerProfile.licensing_and_legal_notes}
                    </p>
                  )}
                  {careerProfile.mandatory_qualifications?.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-amber-200/90">
                      {careerProfile.mandatory_qualifications.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {careerProfile.uncertainty_notes?.length > 0 && (
                <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-300">Uncertainty Notes: </span>
                  {careerProfile.uncertainty_notes.join(' • ')}
                </div>
              )}
            </section>
          )}

          <PlanViewer
            planResult={planResult}
            isGenerating={isGenerating}
            error={generationError}
            onClear={clearPlan}
            showFullPageLink
          />
        </div>
      </div>
    </div>
  )
}
