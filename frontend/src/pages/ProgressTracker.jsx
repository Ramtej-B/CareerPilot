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

export default function ProgressTracker() {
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <BarChart3 className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Active Roadmap to Track
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a career roadmap first to track daily task completions, log newly acquired skills, and inspect closed-loop adaptations.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Go to Dashboard
        </Link>
      </div>
    )
  }

  const tasks = planResult.daily_tasks || []
  const completedCount = tasks.filter((t) => t.completed).length
  const skills = planResult.skill_list || []
  const readiness = planResult.readiness_metrics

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
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-200">
          {lastAdaptationNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Tasks Completed</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {completedCount} / {tasks.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {readiness?.completed_tasks_pct ?? 0}% task completion
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Preparation Readiness</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-300">
            {readiness?.preparation_readiness_score ?? 0}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Roadmap version v{planResult.version || 1}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Milestones Achieved</p>
          <p className="mt-1 text-2xl font-semibold text-violet-300">
            {(planResult.milestones || []).filter((m) => m.completed).length} /{' '}
            {(planResult.milestones || []).length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Preserved across adaptations
          </p>
        </div>
      </div>

      {/* Mastery Chart */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <h3 className="text-sm font-semibold text-white">
          Current vs Target Skill Proficiency
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b1120',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="current" name="Current %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="target" name="Target %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Closed-loop Adaptation Triggers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form
          onSubmit={onAddSkill}
          className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white">
            Log Newly Acquired Skill
          </h3>
          <p className="text-xs text-slate-400">
            Observe → Analyze → Adapt: recalculates skill gaps and priorities while preserving completed tasks.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="e.g., PyTorch or Air Navigation"
              className="min-w-[180px] flex-1 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            />
            <select
              value={newSkillLevel}
              onChange={(e) => setNewSkillLevel(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <button
              type="submit"
              disabled={isMutating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              Adapt
            </button>
          </div>
        </form>

        <form
          onSubmit={onMissedDeadline}
          className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white">
            Missed Deadline Rebalancer
          </h3>
          <p className="text-xs text-slate-400">
            Shifts remaining incomplete tasks forward without losing completed milestones.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="90"
              value={missedDays}
              onChange={(e) => setMissedDays(e.target.value)}
              className="w-24 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            />
            <span className="text-xs text-slate-400">days missed</span>
            <button
              type="submit"
              disabled={isMutating}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 disabled:opacity-60"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Shift Schedule
            </button>
          </div>
        </form>
      </div>

      {/* Task Checklist + Version History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-7">
          <h3 className="text-sm font-semibold text-white">Daily Task Log</h3>
          {tasks.map((task) => (
            <label
              key={task.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800/90 bg-[#0b1120]/90 p-3 text-xs"
            >
              <input
                type="checkbox"
                checked={Boolean(task.completed)}
                disabled={isMutating}
                onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-violet-500"
              />
              <div className="flex-1">
                <div className="flex justify-between gap-2">
                  <span className={task.completed ? 'line-through text-slate-500' : 'font-medium text-white'}>
                    Day {task.day}: {task.title}
                  </span>
                  <span className="text-slate-400">{task.estimated_hours}h</span>
                </div>
                <p className="mt-0.5 text-slate-400">{task.description}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="space-y-2 lg:col-span-5">
          <h3 className="text-sm font-semibold text-white">Adaptation Version Log</h3>
          {versions.map((ver) => (
            <div
              key={ver.version}
              className="rounded-xl border border-slate-800/90 bg-[#0b1120]/90 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-violet-300">v{ver.version}</span>
                <span className="text-emerald-300">{ver.readiness_score}% ready</span>
              </div>
              <p className="mt-1 text-slate-300">{ver.adaptation_reason}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
