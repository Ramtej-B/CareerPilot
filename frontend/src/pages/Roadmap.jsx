import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  FileText,
  GitBranch,
  Layers,
  Map,
  Plus,
  Sparkles,
} from 'lucide-react'
import InteractiveRoadmap from '../components/InteractiveRoadmap'
import PlanViewer from '../components/PlanViewer'
import { useCareer } from '../context/CareerContext'
import { Card, EmptyState } from '../components/ui'

export default function Roadmap() {
  const { planResult, isGenerating, generationError, clearPlan } = useCareer()
  const [tab, setTab] = useState('interactive')

  const readiness = planResult?.readiness_metrics

  return (
    <div className="space-y-6">
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            Active Career Plan
          </p>
          <h2 className="mt-0.5 truncate text-xl font-bold text-gray-900 dark:text-gray-100">
            {planResult ? `${planResult.career_goal} Roadmap` : 'My Roadmap'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {planResult && (
            <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setTab('interactive')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  tab === 'interactive'
                    ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white',
                ].join(' ')}
              >
                <GitBranch className="h-3.5 w-3.5" />
                Interactive View
              </button>
              <button
                type="button"
                onClick={() => setTab('markdown')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  tab === 'markdown'
                    ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white',
                ].join(' ')}
              >
                <FileText className="h-3.5 w-3.5" />
                Full Guide
              </button>
            </div>
          )}

          <Link
            to="/careers"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Career Plan
          </Link>
        </div>
      </Card>

      {planResult && !isGenerating && !generationError && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="p-4" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400">Readiness</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {readiness ? `${readiness.preparation_readiness_score}%` : '—'}
              </p>
            </div>
          </Card>

          <Card padding="p-4" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400">Daily Pace</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {planResult.user_profile?.study_hours ?? planResult.study_hours ?? '—'} hrs / day
              </p>
            </div>
          </Card>

          <Card padding="p-4" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400">Target Finish</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {readiness?.estimated_completion_date || `${planResult.duration} days`}
              </p>
            </div>
          </Card>

          <Card padding="p-4" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400">Skills Included</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {planResult.skill_list?.length || 0} skills
              </p>
            </div>
          </Card>
        </div>
      )}

      {!planResult && !isGenerating && !generationError ? (
        <EmptyState
          icon={Map}
          title="No career roadmap yet"
          description="Create your first personalized roadmap and we'll organize every skill, phase, and study task for you."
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
      ) : isGenerating || generationError || tab === 'markdown' ? (
        <PlanViewer
          planResult={planResult}
          isGenerating={isGenerating}
          error={generationError}
          onClear={clearPlan}
        />
      ) : (
        <InteractiveRoadmap />
      )}
    </div>
  )
}
