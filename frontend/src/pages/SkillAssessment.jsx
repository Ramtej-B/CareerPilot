import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function SkillAssessment() {
  const {
    planResult,
    assessmentAttempts,
    isMutating,
    generationError,
    handleGenerateAssessment,
    handleSubmitAssessment,
  } = useCareer()

  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [activeAnswers, setActiveAnswers] = useState({})
  const [practicalInputs, setPracticalInputs] = useState({})
  const [latestFeedback, setLatestFeedback] = useState(null)

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <Target className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Active Roadmap for Skill Assessment
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a career roadmap on the Dashboard first to view deterministic skill gap scores and run verified competency checks.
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

  const gapAnalysis = planResult.skill_gap_analysis
  const skills = planResult.skill_list || []
  const assessments = planResult.assessments || []
  const readiness = planResult.readiness_metrics

  const targetSkillForNewQuiz = selectedSkillId || skills[0]?.id || ''

  const onSubmitQuiz = async (assessment) => {
    const selectedIdx = activeAnswers[assessment.id]
    if (selectedIdx === undefined) return
    const res = await handleSubmitAssessment({
      assessment_id: assessment.id,
      selected_option_index: Number(selectedIdx),
    })
    if (res?.attempt) {
      setLatestFeedback(res.attempt)
    }
  }

  const onSubmitPractical = async (assessment) => {
    const responseText = practicalInputs[assessment.id] || ''
    if (!responseText.trim()) return
    const res = await handleSubmitAssessment({
      assessment_id: assessment.id,
      response_text: responseText,
    })
    if (res?.attempt) {
      setLatestFeedback(res.attempt)
    }
  }

  return (
    <div className="space-y-6">
      {/* Deterministic Coverage Distinction */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Self-Reported Coverage</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {readiness?.self_reported_coverage_pct ?? 0}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Based on your initial intake profile & completed tasks
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Verified Assessment Coverage</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-300">
            {readiness?.verified_assessment_coverage_pct ?? 0}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Earned strictly by passing CareerPilot competency assessments
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <p className="text-xs text-slate-400">Total Remaining Effort</p>
          <p className="mt-1 text-2xl font-semibold text-violet-300">
            {readiness?.remaining_estimated_hours ?? 0} hrs
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            ~{readiness?.estimated_days_required ?? 0} days at {planResult.study_hours}h/day
          </p>
        </div>
      </div>

      {generationError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-3 text-xs text-rose-200">
          {generationError}
        </div>
      )}

      {latestFeedback && (
        <div
          className={[
            'flex items-start gap-3 rounded-2xl border px-5 py-4 text-xs',
            latestFeedback.passed
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-200',
          ].join(' ')}
        >
          {latestFeedback.passed ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          )}
          <div>
            <p className="text-sm font-semibold text-white">
              Assessment {latestFeedback.passed ? 'Passed' : 'Needs Improvement'} — Score:{' '}
              {Math.round(latestFeedback.score)}%
            </p>
            <p className="mt-1 leading-relaxed">{latestFeedback.feedback}</p>
          </div>
        </div>
      )}

      {/* Deterministic Skill Gap Priority Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1120]/90">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            Deterministic Skill Gap Analysis
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Prioritized in Python using importance weight, proficiency deficit, and prerequisite unlock impact.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Skill</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Current</th>
                <th className="px-4 py-3 font-semibold">Target</th>
                <th className="px-4 py-3 font-semibold">Deficit</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Est. Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {(gapAnalysis?.prioritized_gaps || []).map((gap) => (
                <tr key={gap.skill_id} className="hover:bg-slate-900/40">
                  <td className="px-4 py-3 font-semibold text-violet-300">
                    #{gap.priority_rank}
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    {gap.skill_name}
                    {gap.prerequisite_gaps?.length > 0 && (
                      <p className="text-[10px] text-amber-300/85">
                        Prereq gaps: {gap.prerequisite_gaps.join(', ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {gap.category.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3">{gap.current_proficiency}%</td>
                  <td className="px-4 py-3">{gap.required_proficiency}%</td>
                  <td className="px-4 py-3 font-semibold text-rose-300">
                    {gap.deficit}%
                  </td>
                  <td className="px-4 py-3">
                    {gap.proficiency_source === 'verified_assessment' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </span>
                    ) : (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                        Self-reported
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{gap.estimated_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Generate New Assessment */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Generate Targeted Competency Check
            </h3>
            <p className="text-xs text-slate-400">
              Ask the Assessment Agent (Groq) to generate a new quiz or practical exercise for any skill.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetSkillForNewQuiz}
              onChange={(e) => setSelectedSkillId(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isMutating || !targetSkillForNewQuiz}
              onClick={() => handleGenerateAssessment(targetSkillForNewQuiz, 'quiz')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlusCircle className="h-3.5 w-3.5" />
              )}
              New Quiz
            </button>
            <button
              type="button"
              disabled={isMutating || !targetSkillForNewQuiz}
              onClick={() =>
                handleGenerateAssessment(targetSkillForNewQuiz, 'practical')
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 disabled:opacity-60"
            >
              New Practical Exercise
            </button>
          </div>
        </div>
      </section>

      {/* Assessment Runner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {assessments.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium text-violet-300">
                  {item.skill_name} • {item.assessment_type.toUpperCase()}
                </span>
                {item.passed !== null && item.passed !== undefined && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      item.passed
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-orange-500/15 text-orange-300'
                    }`}
                  >
                    {item.passed ? 'Passed' : 'Needs Improvement'} (
                    {Math.round(item.last_score || 0)}%)
                  </span>
                )}
              </div>

              <h4 className="mt-2 text-sm font-semibold text-white">
                {item.title}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {item.question}
              </p>

              {item.assessment_type === 'quiz' ? (
                <div className="mt-4 space-y-2">
                  {(item.options || []).map((opt, idx) => (
                    <label
                      key={`${item.id}-opt-${idx}`}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200 hover:border-violet-500/40"
                    >
                      <input
                        type="radio"
                        name={item.id}
                        checked={activeAnswers[item.id] === idx}
                        onChange={() =>
                          setActiveAnswers((prev) => ({
                            ...prev,
                            [item.id]: idx,
                          }))
                        }
                        className="accent-violet-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {item.rubric?.length > 0 && (
                    <p className="text-[11px] text-slate-400">
                      Rubric: {item.rubric.join(' | ')}
                    </p>
                  )}
                  <textarea
                    rows={4}
                    value={practicalInputs[item.id] || ''}
                    onChange={(e) =>
                      setPracticalInputs((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Write your structured solution or explanation..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                item.assessment_type === 'quiz'
                  ? onSubmitQuiz(item)
                  : onSubmitPractical(item)
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
            >
              Submit & Update Roadmap
            </button>
          </div>
        ))}
      </div>

      {assessmentAttempts.length > 0 && (
        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
          <h3 className="text-sm font-semibold text-white">
            Recorded Assessment History (SQLite)
          </h3>
          <div className="mt-3 space-y-2">
            {assessmentAttempts.map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{att.skill_id}</span>
                  <p className="text-slate-400">{att.feedback}</p>
                </div>
                <span
                  className={`shrink-0 font-semibold ${
                    att.passed ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {Math.round(att.score)}%
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
