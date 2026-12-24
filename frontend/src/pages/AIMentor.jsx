import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Loader2, MessageSquare, Send, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

const QUICK_PROMPTS = [
  'What should I study today?',
  'Why should I learn my top priority skill?',
  'Explain the first topic in my roadmap from scratch.',
  'How far am I from finishing my plan?',
  'Change my roadmap to 2 hours per day.',
  'Suggest free resources for my roadmap.',
]

export default function AIMentor() {
  const {
    planResult,
    mentorMessages,
    isMutating,
    generationError,
    handleSendMentorMessage,
    handleAdaptRoadmap,
  } = useCareer()

  const [input, setInput] = useState('')

  if (!planResult) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Start chatting with your AI Mentor"
        description="Create a career roadmap first so your mentor can give advice tailored to your goal, skills, and schedule."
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

  const pendingProposals = (planResult.adaptation_recommendations || []).filter(
    (r) => r.status === 'pending_approval'
  )

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim() || isMutating) return
    const text = input.trim()
    setInput('')
    await handleSendMentorMessage(text)
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <Card padding="p-4" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Roadmap Context
          </p>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {planResult.career_goal}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="indigo">
            {planResult.readiness_metrics?.preparation_readiness_score ?? 0}% ready
          </Badge>
          <Link
            to="/roadmap"
            className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            View Roadmap
          </Link>
        </div>
      </Card>

      {pendingProposals.map((prop) => (
        <NotificationBanner key={prop.id} tone="warning" title={prop.summary}>
          <p>{prop.reason}</p>
          <div className="mt-2.5 flex gap-2">
            <Button
              size="sm"
              variant="amber"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ approve_proposal_id: prop.id })}
            >
              Approve Update
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ dismiss_proposal_id: prop.id })}
            >
              Dismiss
            </Button>
          </div>
        </NotificationBanner>
      ))}

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isMutating}
            onClick={() => handleSendMentorMessage(q)}
            className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <Card padding="p-5" className="min-h-[380px] space-y-4">
        {mentorMessages.length === 0 && (
          <div className="py-16 text-center text-sm text-gray-500 dark:text-slate-400">
            Ask a question above or type below to get guidance on your career roadmap.
          </div>
        )}

        {mentorMessages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            className={[
              'rounded-2xl p-4 text-sm',
              msg.role === 'user'
                ? 'ml-auto max-w-xl bg-indigo-600 text-white dark:bg-indigo-500'
                : 'mr-auto max-w-3xl border border-gray-200 bg-gray-50 text-gray-800 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200',
            ].join(' ')}
          >
            <p
              className={[
                'mb-1 text-[11px] font-semibold uppercase tracking-wider',
                msg.role === 'user' ? 'text-indigo-100' : 'text-gray-500 dark:text-slate-400',
              ].join(' ')}
            >
              {msg.role === 'user' ? 'You' : 'CareerPilot Mentor'}
            </p>
            {msg.role === 'user' ? (
              <p className="leading-relaxed">{msg.content}</p>
            ) : (
              <div className="cp-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
            )}
          </div>
        ))}

        {isMutating && (
          <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Thinking through your roadmap...
          </div>
        )}
      </Card>

      {generationError && (
        <NotificationBanner tone="error">{generationError}</NotificationBanner>
      )}

      <form onSubmit={onSubmit} className="flex gap-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isMutating}
          placeholder="Ask your mentor a question..."
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-gray-100 dark:placeholder:text-slate-500"
        />
        <Button type="submit" disabled={isMutating || !input.trim()} className="px-5">
          <Send className="h-4 w-4" />
          Send
        </Button>
      </form>
    </div>
  )
}
