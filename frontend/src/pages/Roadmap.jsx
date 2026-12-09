import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  FileText,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react'
import InteractiveRoadmap from '../components/InteractiveRoadmap'
import PlanViewer from '../components/PlanViewer'
import { useCareer } from '../context/CareerContext'

export default function Roadmap() {
  const { planResult, isGenerating, generationError, clearPlan } = useCareer()
  const [tab, setTab] = useState('interactive') // 'interactive' | 'markdown'

  const readiness = planResult?.readiness_metrics

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/85 px-5 py-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
            Active Preparation Plan {planResult ? `• v${planResult.version || 1}` : ''}
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-white">
            {planResult
              ? `${planResult.career_goal} Roadmap`
              : 'Career Roadmap Workspace'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {planResult && (
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => setTab('interactive')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium',
                  tab === 'interactive'
                    ? 'bg-violet-600/25 text-white'
                    : 'text-slate-400 hover:text-white',
                ].join(' ')}
              >
                <GitBranch className="h-3.5 w-3.5" />
                Interactive Explorer
              </button>
              <button
                type="button"
                onClick={() => setTab('markdown')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium',
                  tab === 'markdown'
                    ? 'bg-violet-600/25 text-white'
                    : 'text-slate-400 hover:text-white',
                ].join(' ')}
              >
                <FileText className="h-3.5 w-3.5" />
                Full Report (.md)
              </button>
            </div>
          )}

          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/40 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {planResult ? 'New / Edit Profile' : 'Back to Dashboard'}
          </Link>
        </div>
      </div>

      {planResult && !isGenerating && !generationError && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">Preparation Readiness</p>
              <p className="text-sm font-semibold text-white">
                {readiness ? `${readiness.preparation_readiness_score}%` : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">Daily Pace</p>
              <p className="text-sm font-semibold text-white">
                {planResult.study_hours} hrs / day
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">Est. Completion</p>
              <p className="text-sm font-semibold text-white">
                {readiness?.estimated_completion_date || `${planResult.duration} days`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">Skill Nodes</p>
              <p className="text-sm font-semibold text-white">
                {planResult.skill_list?.length || 0} skills mapped
              </p>
            </div>
          </div>
        </div>
      )}

      {!planResult || isGenerating || generationError || tab === 'markdown' ? (
        <PlanViewer
          planResult={planResult}
          isGenerating={isGenerating}
          error={generationError}
          onClear={clearPlan}
          emptyAction={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 hover:from-violet-500 hover:to-blue-500"
            >
              <Sparkles className="h-4 w-4" />
              Generate Roadmap on Dashboard
            </Link>
          }
        />
      ) : (
        <InteractiveRoadmap />
      )}
    </div>
  )
}
