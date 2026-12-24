import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Mic, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

export default function MockInterviews() {
  const { planResult, isMutating, handleGenerateAssessment, handleSubmitAssessment } = useCareer()
  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [answerMap, setAnswerMap] = useState({})
  const [feedback, setFeedback] = useState(null)

  if (!planResult) {
    return (
      <EmptyState
        icon={Mic}
        title="Practice real interview scenarios"
        description="Create a career roadmap first to generate tailored interview questions with helpful feedback."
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
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Mock Interviews — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            Practice realistic questions tailored to your roadmap skills and get constructive feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetSkillId}
            onChange={(e) => setSelectedSkillId(e.target.value)}
            aria-label="Select skill to practice"
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button disabled={isMutating || !targetSkillId} size="sm" onClick={onGenerateScenario}>
            {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mic className="h-3.5 w-3.5" />}
            New Practice Question
          </Button>
        </div>
      </Card>

      {feedback && (
        <NotificationBanner
          tone={feedback.passed ? 'success' : 'info'}
          title={`Feedback (${Math.round(feedback.score)}% — ${feedback.passed ? 'Strong answer' : 'Room to grow'})`}
        >
          {feedback.feedback}
        </NotificationBanner>
      )}

      {practicalPrompts.length === 0 ? (
        <EmptyState
          icon={Mic}
          title="Ready to practice?"
          description="Pick a skill above and click New Practice Question to start your first mock interview scenario."
        />
      ) : (
        <div className="space-y-4">
          {practicalPrompts.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="indigo">{item.skill_name}</Badge>
                {item.last_score !== null && item.last_score !== undefined && (
                  <Badge tone={item.passed ? 'green' : 'amber'}>
                    Last score: {Math.round(item.last_score)}%
                  </Badge>
                )}
              </div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-gray-700 dark:text-slate-300">
                {item.question}
              </p>
              {item.rubric?.length > 0 && (
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Tip — focus on: {item.rubric.join(' • ')}
                </p>
              )}
              <textarea
                rows={4}
                value={answerMap[item.id] || ''}
                onChange={(e) =>
                  setAnswerMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                placeholder="Write your response as you would explain it in an interview..."
                className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
              <div>
                <Button size="sm" disabled={isMutating} onClick={() => onSubmitResponse(item)}>
                  Get Feedback
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
