import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Layers, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Card, EmptyState, ProgressBar } from '../components/ui'

export default function SkillGapAnalysis() {
  const { planResult } = useCareer()

  if (!planResult) {
    return (
      <EmptyState
        icon={Layers}
        title="No skill overview yet"
        description="Create a career roadmap first to see which skills you already have and which ones to focus on."
        action={
          <Link
            to="/careers"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            Create My Roadmap
          </Link>
        }
      />
    )
  }

  const gap = planResult.skill_gap_analysis || {}
  const readiness = planResult.readiness_metrics || {}
  const missing = gap.missing_skills || []
  const weak = gap.weak_skills || []
  const strong = gap.strong_skills || []
  const prioritized = gap.prioritized_gaps || []
  const prereqGaps = gap.prerequisite_gaps || []

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Readiness</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {readiness.preparation_readiness_score ?? 0}%
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">New to Learn</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{missing.length}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Developing</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">{weak.length}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Strong</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{strong.length}</p>
        </Card>
      </div>

      {gap.summary && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Summary</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
            {gap.summary}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Priority Skills to Build
          </h3>
          {prioritized.length === 0 ? (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              You meet all target skills for this roadmap!
            </p>
          ) : (
            prioritized.map((item, idx) => (
              <div key={item.skill_id || idx} className="cp-surface-muted space-y-2 rounded-xl p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {idx + 1}. {item.skill_name}
                  </span>
                  <Badge tone="indigo">~{item.estimated_hours ?? 10} hrs</Badge>
                </div>
                <ProgressBar
                  value={Math.min(
                    100,
                    Math.round(
                      ((item.current_proficiency ?? 0) /
                        Math.max(item.required_proficiency ?? item.target_proficiency ?? 80, 1)) *
                        100
                    )
                  )}
                  height="h-1.5"
                />
                <p className="text-gray-500 dark:text-slate-400">
                  Current {item.current_proficiency ?? 0}% → Goal{' '}
                  {item.required_proficiency ?? item.target_proficiency ?? 80}%
                </p>
              </div>
            ))
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Prerequisites to Cover First
              </h3>
            </div>
            {prereqGaps.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {prereqGaps.map((p) => (
                  <Badge key={p} tone="amber">
                    {p}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                No missing prerequisites right now.
              </p>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Your Strengths
              </h3>
            </div>
            {strong.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {strong.map((s) => (
                  <Badge key={s} tone="green">
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Complete lessons and assessments to grow your verified strengths.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
