import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Flag,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCareer } from '../context/CareerContext'
import { useTheme } from '../context/ThemeContext'
import CareerForm from '../components/CareerForm'
import {
  Badge,
  Card,
  NotificationBanner,
  ProgressBar,
} from '../components/ui'

function buildWeeklyChart(weeklySchedules, studyHours, duration) {
  if (Array.isArray(weeklySchedules) && weeklySchedules.length > 0) {
    return weeklySchedules.slice(0, 10).map((w) => ({
      label: `Wk ${w.week}`,
      hours: Number(w.total_hours) || 0,
    }))
  }

  const hours = Number(studyHours)
  const days = Number(duration)
  if (!Number.isFinite(hours) || hours <= 0 || !Number.isFinite(days) || days < 1) {
    return []
  }

  const buckets = []
  let remaining = days
  let week = 1
  while (remaining > 0 && buckets.length < 8) {
    const active = Math.min(7, remaining)
    buckets.push({ label: `Wk ${week}`, hours: Number((active * hours).toFixed(1)) })
    remaining -= active
    week += 1
  }
  return buckets
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { isDark } = useTheme()
  const {
    planResult,
    savedRoadmaps,
    versions,
    isMutating,
    loadRoadmapById,
    handleToggleTask,
  } = useCareer()

  const displayName = user?.username || 'there'

  const tasks = useMemo(() => planResult?.daily_tasks || [], [planResult?.daily_tasks])
  const completedTasks = tasks.filter((t) => t.completed).length
  const completionPct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  const upcomingTasks = useMemo(() => {
    const pending = tasks.filter((t) => !t.completed)
    return (pending.length > 0 ? pending : tasks).slice(0, 4)
  }, [tasks])

  const milestones = useMemo(
    () => (planResult?.milestones || []).slice(0, 4),
    [planResult?.milestones]
  )

  const focusSkills = useMemo(() => {
    const gaps = planResult?.skill_gap_analysis?.prioritized_gaps || []
    return gaps.slice(0, 4)
  }, [planResult?.skill_gap_analysis?.prioritized_gaps])

  const chartData = useMemo(
    () =>
      buildWeeklyChart(
        planResult?.weekly_schedules,
        planResult?.user_profile?.study_hours ?? planResult?.study_hours,
        planResult?.user_profile?.duration ?? planResult?.duration
      ),
    [planResult]
  )

  const readiness = planResult?.readiness_metrics
  const recentUpdates = (versions || []).slice(-3).reverse()

  // Welcoming empty state when user has no roadmap yet
  if (!planResult) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            Welcome, {displayName}
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Let&apos;s build your first personalized career roadmap in just a few simple steps.
          </p>
        </div>

        {savedRoadmaps.length > 0 && (
          <Card padding="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                Or continue a saved career plan
              </span>
              <div className="flex flex-wrap gap-2">
                {savedRoadmaps.slice(0, 4).map((rm) => (
                  <button
                    key={rm.roadmap_id}
                    type="button"
                    disabled={isMutating}
                    onClick={() => loadRoadmapById(rm.roadmap_id)}
                    className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15"
                  >
                    {rm.career_goal}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        )}

        <CareerForm onSuccess={() => navigate('/roadmap')} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Active Goal Banner */}
      <Card padding="p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-1.5">
            <Badge tone="indigo">Active Career Goal</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              Welcome back, {displayName}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-400">
              You&apos;re working toward{' '}
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {planResult.career_goal}
              </span>
              {readiness?.estimated_completion_date
                ? ` • Estimated finish: ${readiness.estimated_completion_date}`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              Continue Learning
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ai-mentor"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Ask AI Mentor
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <ProgressBar
              value={completionPct}
              tone="green"
              label={`Roadmap Progress (${completedTasks}/${tasks.length} tasks)`}
            />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-slate-400">
              Current Readiness
            </p>
            <p className="mt-1 text-lg font-bold text-gray-900 dark:text-gray-100">
              {typeof readiness?.preparation_readiness_score === 'number'
                ? `${readiness.preparation_readiness_score}%`
                : 'Building'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-slate-400">
              Daily Study Pace
            </p>
            <p className="mt-1 text-lg font-bold text-gray-900 dark:text-gray-100">
              {planResult.user_profile?.study_hours ?? planResult.study_hours ?? '—'} hrs/day
            </p>
          </div>
        </div>
      </Card>

      {/* Genuine Warnings (qualifications, feasibility, uncertainty) */}
      {planResult.warnings?.length > 0 && (
        <div className="space-y-2.5">
          {planResult.warnings.map((w) => (
            <NotificationBanner key={w} tone="warning" title="Helpful note about your plan">
              {w}
            </NotificationBanner>
          ))}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Today's Learning Activities */}
          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  Today&apos;s Learning Activities
                </h3>
              </div>
              <Link
                to="/study-planner"
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View all
              </Link>
            </div>

            {upcomingTasks.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                No daily tasks scheduled yet. Open your roadmap to inspect learning phases.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingTasks.map((task) => (
                  <label
                    key={task.id}
                    className={[
                      'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                      task.completed
                        ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/10'
                        : 'border-gray-200 bg-gray-50/50 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700',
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
                          className={[
                            'text-sm font-medium',
                            task.completed
                              ? 'text-gray-500 line-through dark:text-slate-400'
                              : 'text-gray-900 dark:text-gray-100',
                          ].join(' ')}
                        >
                          {task.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {task.estimated_hours}h
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-slate-400">
                        {task.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </Card>

          {/* Weekly Study Progress Chart */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  Weekly Study Plan
                </h3>
              </div>
              <span className="text-xs text-gray-500 dark:text-slate-400">Hours per week</span>
            </div>

            {chartData.length > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: isDark ? '#94a3b8' : '#6b7280', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: isDark ? '#94a3b8' : '#6b7280', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      unit="h"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#131927' : '#ffffff',
                        borderColor: isDark ? '#2d3b54' : '#e5e7eb',
                        color: isDark ? '#f3f4f6' : '#111827',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="hours"
                      name="Planned hours"
                      fill={isDark ? '#818cf8' : '#4f46e5'}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                Your weekly hours chart will appear once your study schedule is set.
              </p>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Skills Requiring Improvement */}
          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-amber-500" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  Skills to Focus On
                </h3>
              </div>
              <Link
                to="/skill-assessment"
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Practice
              </Link>
            </div>

            {focusSkills.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Great job! No urgent skill gaps right now.
              </p>
            ) : (
              <div className="space-y-3">
                {focusSkills.map((gap) => (
                  <div key={gap.skill_id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {gap.skill_name}
                      </span>
                      <span className="text-gray-500 dark:text-slate-400">
                        {gap.current_proficiency}% → {gap.required_proficiency}%
                      </span>
                    </div>
                    <ProgressBar
                      value={Math.min(
                        100,
                        Math.round(
                          (gap.current_proficiency / Math.max(gap.required_proficiency, 1)) * 100
                        )
                      )}
                      tone="indigo"
                      height="h-1.5"
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Upcoming Milestones */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Flag className="h-4 w-4 text-emerald-500" />
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                Upcoming Milestones
              </h3>
            </div>

            {milestones.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Milestones will appear as you progress through your phases.
              </p>
            ) : (
              <div className="space-y-3">
                {milestones.map((m, idx) => (
                  <div key={m.id || idx} className="flex items-start gap-2.5 text-sm">
                    {m.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-gray-300 dark:text-slate-600" />
                    )}
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{m.title}</p>
                      {m.target_day && (
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                          Target: Day {m.target_day}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Updates */}
          {recentUpdates.length > 0 && (
            <Card>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    Recent Plan Updates
                  </h3>
                </div>
                <Link
                  to="/revision-history"
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  History
                </Link>
              </div>
              <div className="space-y-2.5">
                {recentUpdates.map((v) => (
                  <div
                    key={v.version}
                    className="rounded-xl bg-gray-50 px-3 py-2.5 text-xs dark:bg-slate-900/60"
                  >
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {v.adaptation_reason || v.reason || 'Roadmap updated'}
                    </p>
                    {v.created_at && (
                      <p className="mt-0.5 text-gray-500 dark:text-slate-400">
                        {String(v.created_at).slice(0, 10)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
