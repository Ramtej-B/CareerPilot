import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Layers, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function SkillGapAnalysis() {
  const { planResult } = useCareer()

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <Layers className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Skill Gap Analysis Available
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a roadmap first to compare your current competencies against target role requirements.
        </p>
        <Link
          to="/career-search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Analyze a Career
        </Link>
      </div>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Preparation Readiness</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {readiness.preparation_readiness_score ?? 0}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Missing Skills</p>
          <p className="mt-1 text-2xl font-semibold text-rose-300">{missing.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Weak / Developing</p>
          <p className="mt-1 text-2xl font-semibold text-amber-300">{weak.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Strong / Mastered</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-300">{strong.length}</p>
        </div>
      </div>

      {gap.summary && (
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
          <h3 className="text-sm font-semibold text-white">Gap Diagnosis Summary</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{gap.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Prioritized Learning Gaps</h3>
          {prioritized.length === 0 ? (
            <p className="text-xs text-emerald-300">All target competencies are currently met!</p>
          ) : (
            <div className="space-y-2.5">
              {prioritized.map((item, idx) => (
                <div
                  key={item.skill_id || idx}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {idx + 1}. {item.skill_name}
                    </span>
                    <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                      Gap: {item.gap_score ?? 0}% • {item.importance || 'high'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Current {item.current_proficiency ?? 0}% → Target {item.target_proficiency ?? 80}% • ~{item.estimated_hours ?? 10} hrs
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">Prerequisite Gaps</h3>
            </div>
            {prereqGaps.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {prereqGaps.map((p) => (
                  <span
                    key={p}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No blocking prerequisite gaps detected.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Strong Competencies</h3>
            </div>
            {strong.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {strong.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Complete tasks or pass assessments to build verified strengths.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
