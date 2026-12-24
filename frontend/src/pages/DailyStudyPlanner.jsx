import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckSquare, Clock, Sparkles, Square } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState } from '../components/ui'

export default function DailyStudyPlanner() {
  const { planResult, isMutating, handleToggleTask, handleAdaptRoadmap } = useCareer()
  const [filterType, setFilterType] = useState('all')
  const [showCompleted, setShowCompleted] = useState(true)

  if (!planResult) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No study schedule yet"
        description="Create a career roadmap first to see your daily learning activities and weekly milestones."
        action={
          <Link
            to="/careers"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            Create Study Plan
          </Link>
        }
      />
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
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Study Planner — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            {planResult.user_profile?.study_hours ?? planResult.study_hours ?? 2} hrs/day •{' '}
            {planResult.user_profile?.duration ?? planResult.duration ?? 30} days target • Completed work is always saved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter activities by type"
            className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All activities</option>
            <option value="study">Study</option>
            <option value="practice">Practice</option>
            <option value="project">Project</option>
            <option value="assessment">Assessment</option>
            <option value="review">Review</option>
          </select>
          <Button variant="secondary" size="sm" onClick={() => setShowCompleted((v) => !v)}>
            {showCompleted ? 'Hide Completed' : 'Show Completed'}
          </Button>
          <Button
            variant="soft"
            size="sm"
            disabled={isMutating}
            onClick={() => handleAdaptRoadmap({ event_type: 'missed_deadline', missed_days: 2 })}
          >
            Shift Remaining +2 Days
          </Button>
        </div>
      </Card>

      {weekly.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Weekly Milestones
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {weekly.map((w) => (
              <Card key={w.week} padding="p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Week {w.week}
                  </span>
                  <span className="text-gray-500 dark:text-slate-400">{w.total_hours} hrs</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-gray-900 dark:text-gray-100">
                  {w.focus}
                </p>
                {w.deliverable && (
                  <p className="mt-1 text-xs text-gray-600 dark:text-slate-400">{w.deliverable}</p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Daily Schedule ({tasks.length})
        </h3>
        <div className="space-y-2">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              disabled={isMutating}
              onClick={() => handleToggleTask(task.id, !task.completed)}
              className="flex w-full items-start gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-3.5 text-left transition-colors hover:border-indigo-300 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700"
            >
              {task.completed ? (
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-gray-400 dark:text-slate-500" />
              )}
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
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
                    <Badge tone="neutral" className="capitalize">
                      {task.task_type}
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {task.estimated_hours}h
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-gray-600 dark:text-slate-400">{task.description}</p>
              </div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}
