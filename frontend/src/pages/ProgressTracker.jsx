import { useState } from 'react'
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
import { BarChart3, CalendarPlus, Plus, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { useTheme } from '../context/ThemeContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

export default function ProgressTracker() {
  const { isDark } = useTheme()
  const {
    planResult,
    versions,
    isMutating,
    lastAdaptationNotice,
    handleToggleTask,
    handleAdaptRoadmap,
  } = useCareer()

  const [newSkill, setNewSkill] = useState('')
  const [newSkillLevel, setNewSkillLevel] = useState('intermediate')
  const [missedDays, setMissedDays] = useState('3')

  if (!planResult) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No progress to track yet"
        description="Create a career roadmap first to track completed activities, skill growth, and milestones."
        action={
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            Create My Roadmap
          </Link>
        }
      />
    )
  }

  const tasks = planResult.daily_tasks || []
  const completedCount = tasks.filter((t) => t.completed).length
  const skills = planResult.skill_list || []
  const readiness = planResult.readiness_metrics
  const milestones = planResult.milestones || []

  const chartData = skills.slice(0, 10).map((s) => ({
    name: s.name.length > 14 ? `${s.name.slice(0, 13)}…` : s.name,
    current: s.current_proficiency,
    target: s.target_proficiency,
  }))

  const onAddSkill = async (e) => {
    e.preventDefault()
    if (!newSkill.trim()) return
    await handleAdaptRoadmap({
      event_type: 'skill_acquired',
      skill_name: newSkill.trim(),
      proficiency_level: newSkillLevel,
    })
    setNewSkill('')
  }

  const onMissedDeadline = async (e) => {
    e.preventDefault()
    const days = Number(missedDays)
    if (!Number.isInteger(days) || days < 1) return
    await handleAdaptRoadmap({
      event_type: 'missed_deadline',
      missed_days: days,
    })
  }

  return (
    <div className="space-y-6">
      {lastAdaptationNotice && (
        <NotificationBanner tone="info">{lastAdaptationNotice}</NotificationBanner>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Activities Completed</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {completedCount} / {tasks.length}
          </p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            {readiness?.completed_tasks_pct ?? 0}% complete
          </p>
        </Card>

        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Overall Readiness</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {readiness?.preparation_readiness_score ?? 0}%
          </p>
        </Card>

        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Milestones Reached</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {milestones.filter((m) => m.completed).length} / {milestones.length}
          </p>
        </Card>
      </div>

      {/* Mastery Chart */}
      <Card>
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Your Skills vs. Goal Level
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'}
                vertical={false}
              />
              <XAxis dataKey="name" tick={{ fill: isDark ? '#94a3b8' : '#6b7280', fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: isDark ? '#94a3b8' : '#6b7280', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#131927' : '#ffffff',
                  borderColor: isDark ? '#2d3b54' : '#e5e7eb',
                  color: isDark ? '#f3f4f6' : '#111827',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="current" name="Current %" fill={isDark ? '#818cf8' : '#4f46e5'} radius={[4, 4, 0, 0]} />
              <Bar dataKey="target" name="Target %" fill={isDark ? '#34d399' : '#10b981'} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Helpful Plan Adjustments */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <form onSubmit={onAddSkill} className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Add a skill you&apos;ve learned
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                We&apos;ll update your priorities while keeping your completed work intact.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="e.g., SQL or Public Speaking"
                className="min-w-[160px] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <Button type="submit" size="sm" disabled={isMutating}>
                <Plus className="h-3.5 w-3.5" />
                Update Plan
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <form onSubmit={onMissedDeadline} className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Missed a few study days?
              </h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                Shift upcoming activities forward smoothly without losing any progress.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="90"
                value={missedDays}
                onChange={(e) => setMissedDays(e.target.value)}
                className="w-20 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
              <span className="text-xs text-gray-500 dark:text-slate-400">days</span>
              <Button type="submit" variant="soft" size="sm" disabled={isMutating} className="ml-auto">
                <CalendarPlus className="h-3.5 w-3.5" />
                Reschedule
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Activity Checklist + Updates */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-7">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Activity Checklist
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
                  <div className="flex justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        task.completed
                          ? 'text-gray-500 line-through dark:text-slate-400'
                          : 'text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      Day {task.day}: {task.title}
                    </span>
                    <span className="text-gray-500 dark:text-slate-400">{task.estimated_hours}h</span>
                  </div>
                  <p className="mt-0.5 text-gray-600 dark:text-slate-400">{task.description}</p>
                </div>
              </label>
            </Card>
          ))}
        </div>

        <div className="space-y-2.5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Recent Plan Updates
          </h3>
          {versions.length === 0 ? (
            <Card padding="p-4">
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Updates will appear here as your plan adjusts.
              </p>
            </Card>
          ) : (
            versions.map((ver) => (
              <Card key={ver.version} padding="p-3.5" className="text-xs">
                <div className="flex items-center justify-between">
                  <Badge tone="indigo">Update {ver.version}</Badge>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {ver.readiness_score}% ready
                  </span>
                </div>
                <p className="mt-1.5 text-gray-700 dark:text-slate-300">
                  {ver.adaptation_reason || ver.reason}
                </p>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
