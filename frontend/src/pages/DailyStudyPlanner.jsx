import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckSquare, Clock, Sparkles, Square } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function DailyStudyPlanner() {
  const { planResult, isMutating, handleToggleTask, handleAdaptRoadmap } = useCareer()
  const [filterType, setFilterType] = useState('all')
  const [showCompleted, setShowCompleted] = useState(true)

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <CalendarDays className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Daily Study Schedule Yet
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a roadmap first to unlock your day-by-day study planner and weekly deliverables.
        </p>
        <Link
          to="/career-search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Create Study Plan
        </Link>
      </div>
    )
  }

  const tasks = (planResult.daily_tasks || []).filter((t) => {
    if (!showCompleted && t.completed) return false
    if (filterType !== 'all' && t.task_type !== filterType) return false
    return true
  })
  const weekly = planResult.weekly_schedules || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Daily & Weekly Study Planner — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {planResult.user_profile?.study_hours ?? 2} hrs/day • {planResult.user_profile?.duration ?? 30} days target • Completed tasks are preserved during adaptations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white"
          >
            <option value="all">All Task Types</option>
            <option value="study">Study</option>
            <option value="practice">Practice</option>
            <option value="project">Project</option>
            <option value="assessment">Assessment</option>
            <option value="review">Review</option>
          </select>
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
          >
            {showCompleted ? 'Hide Completed' : 'Show Completed'}
          </button>
          <button
            type="button"
            disabled={isMutating}
            onClick={() =>
              handleAdaptRoadmap({ event_type: 'missed_deadline', missed_days: 2 })
            }
            className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-60"
          >
            Shift Pending +2 Days
          </button>
        </div>
      </div>

      {weekly.length > 0 && (
        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Weekly Milestones</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {weekly.map((w) => (
              <div
                key={w.week}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-violet-300">Week {w.week}</span>
                  <span className="text-slate-400">{w.total_hours} hrs</span>
                </div>
                <p className="mt-1 text-xs font-medium text-white">{w.focus}</p>
                <p className="mt-1 text-[11px] text-slate-400">{w.deliverable}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Daily Task Queue ({tasks.length})
        </h3>
        <div className="space-y-2">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              disabled={isMutating}
              onClick={() => handleToggleTask(task.id, !task.completed)}
              className="flex w-full items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-left transition hover:border-slate-700 disabled:opacity-60"
            >
              {task.completed ? (
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-sm font-medium ${
                      task.completed ? 'line-through text-slate-500' : 'text-white'
                    }`}
                  >
                    Day {task.day}: {task.title}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="rounded bg-slate-800 px-2 py-0.5 capitalize text-slate-300">
                      {task.task_type}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {task.estimated_hours}h
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-400">{task.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
