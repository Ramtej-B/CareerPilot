import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Mic, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function MockInterviews() {
  const {
    planResult,
    isMutating,
    handleGenerateAssessment,
    handleSubmitAssessment,
  } = useCareer()

  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [answerMap, setAnswerMap] = useState({})
  const [feedback, setFeedback] = useState(null)

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <Mic className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          Generate a Roadmap for Role-Specific Scenario Practice
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Practice realistic scenario and practical interview prompts evaluated against rubric criteria by the Assessment Agent.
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

  const skills = planResult.skill_list || []
  const practicalPrompts = (planResult.assessments || []).filter(
    (a) => a.assessment_type === 'practical'
  )
  const targetSkillId = selectedSkillId || skills[0]?.id || ''

  const onGenerateScenario = async () => {
    if (!targetSkillId) return
    await handleGenerateAssessment(targetSkillId, 'practical')
  }

  const onSubmitResponse = async (item) => {
    const text = answerMap[item.id] || ''
    if (!text.trim()) return
    const res = await handleSubmitAssessment({
      assessment_id: item.id,
      response_text: text,
    })
    if (res?.attempt) setFeedback(res.attempt)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Scenario & Practical Interview Simulator — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Generates scenario prompts for any skill and evaluates your response against real rubrics (no fabricated scores).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetSkillId}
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
            disabled={isMutating || !targetSkillId}
            onClick={onGenerateScenario}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
          >
            {isMutating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
            Generate Scenario Question
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 text-xs text-slate-200">
          <p className="font-semibold text-white">
            Rubric Evaluation: {Math.round(feedback.score)}% (
            {feedback.passed ? 'Passed' : 'Needs Improvement'})
          </p>
          <p className="mt-1 leading-relaxed">{feedback.feedback}</p>
        </div>
      )}

      {practicalPrompts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/60 p-8 text-center text-sm text-slate-400">
          Click <strong className="text-white">Generate Scenario Question</strong> above to practice an interview or practical scenario for any skill in your roadmap.
        </div>
      ) : (
        <div className="space-y-4">
          {practicalPrompts.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-300">
                  {item.skill_name}
                </span>
                {item.last_score !== null && item.last_score !== undefined && (
                  <span className="text-xs font-semibold text-emerald-300">
                    Last Score: {Math.round(item.last_score)}%
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-white">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-300">
                {item.question}
              </p>
              {item.rubric?.length > 0 && (
                <p className="text-[11px] text-slate-400">
                  Evaluation Rubric: {item.rubric.join(' • ')}
                </p>
              )}
              <textarea
                rows={4}
                value={answerMap[item.id] || ''}
                onChange={(e) =>
                  setAnswerMap((prev) => ({
                    ...prev,
                    [item.id]: e.target.value,
                  }))
                }
                placeholder="Write your structured interview answer here..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-white"
              />
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onSubmitResponse(item)}
                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
              >
                Evaluate Answer & Adapt Roadmap
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
