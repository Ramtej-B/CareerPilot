import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, PlusCircle, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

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
      <EmptyState
        icon={Target}
        title="No skill assessments yet"
        description="Create a career roadmap first to check your understanding with tailored quizzes and practical exercises."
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

  const gapAnalysis = planResult.skill_gap_analysis
  const skills = planResult.skill_list || []
  const assessments = planResult.assessments || []
  const readiness = planResult.readiness_metrics
  const targetSkill = selectedSkillId || skills[0]?.id || ''

  const onSubmitQuiz = async (assessment) => {
    const selectedIdx = activeAnswers[assessment.id]
    if (selectedIdx === undefined) return
    const res = await handleSubmitAssessment({
      assessment_id: assessment.id,
      selected_option_index: Number(selectedIdx),
    })
    if (res?.attempt) setLatestFeedback(res.attempt)
  }

  const onSubmitPractical = async (assessment) => {
    const responseText = practicalInputs[assessment.id] || ''
    if (!responseText.trim()) return
    const res = await handleSubmitAssessment({
      assessment_id: assessment.id,
      response_text: responseText,
    })
    if (res?.attempt) setLatestFeedback(res.attempt)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Self-Reported Progress</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {readiness?.self_reported_coverage_pct ?? 0}%
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Verified by Assessment</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {readiness?.verified_assessment_coverage_pct ?? 0}%
          </p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">Estimated Remaining Effort</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {readiness?.remaining_estimated_hours ?? 0} hrs
          </p>
        </Card>
      </div>

      {generationError && (
        <NotificationBanner tone="error">{generationError}</NotificationBanner>
      )}

      {latestFeedback && (
        <NotificationBanner
          tone={latestFeedback.passed ? 'success' : 'warning'}
          title={`${latestFeedback.passed ? 'Great work! You passed' : 'Keep practicing'} — ${Math.round(latestFeedback.score)}%`}
        >
          {latestFeedback.feedback}
        </NotificationBanner>
      )}

      {/* Priority Skills Table */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Skill Priority Overview
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            Skills ranked by how much they help you reach your goal.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 dark:bg-slate-900/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Skill</th>
                <th className="px-4 py-3 font-semibold">Current</th>
                <th className="px-4 py-3 font-semibold">Target</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Est. Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-slate-800/80 dark:text-slate-300">
              {(gapAnalysis?.prioritized_gaps || []).map((gap) => (
                <tr key={gap.skill_id} className="hover:bg-gray-50 dark:hover:bg-slate-900/40">
                  <td className="px-4 py-3 font-semibold text-indigo-600 dark:text-indigo-400">
                    {gap.priority_rank}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                    {gap.skill_name}
                  </td>
                  <td className="px-4 py-3">{gap.current_proficiency}%</td>
                  <td className="px-4 py-3">{gap.required_proficiency}%</td>
                  <td className="px-4 py-3">
                    {gap.proficiency_source === 'verified_assessment' ? (
                      <Badge tone="green">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Self-reported</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">{gap.estimated_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* New Check Generator */}
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Start a new skill check
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Pick any skill from your roadmap to generate a quick quiz or practice prompt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetSkill}
            onChange={(e) => setSelectedSkillId(e.target.value)}
            aria-label="Select skill for assessment"
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={isMutating || !targetSkill}
            onClick={() => handleGenerateAssessment(targetSkill, 'quiz')}
          >
            {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlusCircle className="h-3.5 w-3.5" />}
            New Quiz
          </Button>
          <Button
            variant="soft"
            size="sm"
            disabled={isMutating || !targetSkill}
            onClick={() => handleGenerateAssessment(targetSkill, 'practical')}
          >
            New Exercise
          </Button>
        </div>
      </Card>

      {/* Assessment Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {assessments.map((item) => (
          <Card key={item.id} className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="indigo">
                  {item.skill_name} • {item.assessment_type === 'quiz' ? 'Quiz' : 'Exercise'}
                </Badge>
                {item.passed !== null && item.passed !== undefined && (
                  <Badge tone={item.passed ? 'green' : 'amber'}>
                    {item.passed ? 'Passed' : 'Try again'} ({Math.round(item.last_score || 0)}%)
                  </Badge>
                )}
              </div>

              <h4 className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
                {item.title}
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                {item.question}
              </p>

              {item.assessment_type === 'quiz' ? (
                <div className="mt-4 space-y-2">
                  {(item.options || []).map((opt, idx) => (
                    <label
                      key={`${item.id}-opt-${idx}`}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50/60 px-3.5 py-2.5 text-xs text-gray-800 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200"
                    >
                      <input
                        type="radio"
                        name={item.id}
                        checked={activeAnswers[item.id] === idx}
                        onChange={() =>
                          setActiveAnswers((prev) => ({ ...prev, [item.id]: idx }))
                        }
                        className="accent-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {item.rubric?.length > 0 && (
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      What to include: {item.rubric.join(' • ')}
                    </p>
                  )}
                  <textarea
                    rows={4}
                    value={practicalInputs[item.id] || ''}
                    onChange={(e) =>
                      setPracticalInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Write your answer here..."
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
                  />
                </div>
              )}
            </div>

            <Button
              disabled={isMutating}
              className="mt-4 w-full"
              onClick={() =>
                item.assessment_type === 'quiz' ? onSubmitQuiz(item) : onSubmitPractical(item)
              }
            >
              Submit Answer
            </Button>
          </Card>
        ))}
      </div>

      {assessmentAttempts.length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Recent Assessment Results
          </h3>
          <div className="space-y-2">
            {assessmentAttempts.map((att) => (
              <div
                key={att.id}
                className="cp-surface-muted flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {att.skill_id}
                  </span>
                  <p className="mt-0.5 text-gray-600 dark:text-slate-400">{att.feedback}</p>
                </div>
                <Badge tone={att.passed ? 'green' : 'amber'}>{Math.round(att.score)}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
