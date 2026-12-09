import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Bot, Loader2, Send, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

const QUICK_PROMPTS = [
  'What should I study today?',
  'Why should I learn my top priority skill?',
  'Explain the first topic in my roadmap from scratch.',
  'How far am I from completing my preparation?',
  'Change my roadmap to 2 hours per day.',
  'Recommend a free learning alternative for my roadmap.',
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <Bot className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          Generate a Roadmap to Activate AI Mentor
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          CareerPilot AI Mentor grounds every response in your actual roadmap, skill gaps, task completion, and RAG sources.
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 px-5 py-3.5">
        <div>
          <p className="text-xs text-violet-400">Context-Grounded Coaching</p>
          <h2 className="text-base font-semibold text-white">
            {planResult.career_goal} (v{planResult.version || 1} •{' '}
            {planResult.readiness_metrics?.preparation_readiness_score ?? 0}% Ready)
          </h2>
        </div>
        <Link
          to="/roadmap"
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:text-white"
        >
          View Roadmap
        </Link>
      </div>

      {/* Pending Mentor-triggered Adaptation Approvals */}
      {pendingProposals.map((prop) => (
        <div
          key={prop.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs"
        >
          <div>
            <p className="font-semibold text-amber-100">{prop.summary}</p>
            <p className="text-amber-200/85">{prop.reason}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ approve_proposal_id: prop.id })}
              className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950"
            >
              Approve & Apply
            </button>
            <button
              type="button"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ dismiss_proposal_id: prop.id })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-300"
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isMutating}
            onClick={() => handleSendMentorMessage(q)}
            className="rounded-xl border border-slate-800 bg-[#0b1120] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-violet-500/40 hover:text-white disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation History */}
      <div className="min-h-[380px] space-y-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        {mentorMessages.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-400">
            Ask your CareerPilot AI Mentor anything about your roadmap, prerequisites, exercises, or schedule adjustments.
          </div>
        )}

        {mentorMessages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            className={[
              'rounded-2xl p-4 text-sm',
              msg.role === 'user'
                ? 'ml-auto max-w-xl border border-violet-500/30 bg-violet-600/15 text-white'
                : 'mr-auto max-w-3xl border border-slate-800 bg-slate-950/70 text-slate-200',
            ].join(' ')}
          >
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {msg.role === 'user' ? 'You' : 'CareerPilot AI Mentor'}
            </p>
            <div className="cp-markdown">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.content}
              </ReactMarkdown>
            </div>
            {msg.metadata?.rag_citations?.length > 0 && (
              <div className="mt-3 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
                Sources:{' '}
                {msg.metadata.rag_citations.map((c) => c.title).join(' • ')}
              </div>
            )}
          </div>
        ))}

        {isMutating && (
          <div className="flex items-center gap-2 text-xs text-violet-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            Retrieving roadmap context & thinking...
          </div>
        )}
      </div>

      {generationError && (
        <p className="text-xs text-rose-400">{generationError}</p>
      )}

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isMutating}
          placeholder="Ask your AI Mentor or request a roadmap adaptation..."
          className="flex-1 rounded-xl border border-slate-800 bg-[#0b1120] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isMutating || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  )
}
