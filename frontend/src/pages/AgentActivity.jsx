import { Link } from 'react-router-dom'
import { Activity, Bot, Check, Cpu, Sparkles, X } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function AgentActivity() {
  const { planResult, isMutating, handleAdaptRoadmap } = useCareer()

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <Activity className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Multi-Agent Execution Trace Yet
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate or load a roadmap to inspect the LangGraph agent workflow decisions and adaptive recommendations.
        </p>
        <Link
          to="/career-search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Run Career Agents
        </Link>
      </div>
    )
  }

  const history = planResult.agent_history || []
  const recommendations = planResult.adaptation_recommendations || []

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <h2 className="text-base font-semibold text-white">
          LangGraph Multi-Agent Activity — {planResult.career_goal}
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Live execution trace across Profile, RAG, Research, Skill Discovery, Skill Gap, Roadmap Planning, Resource, Assessment, Progress, Adaptation, and Validation agents.
        </p>
      </div>

      {recommendations.length > 0 && (
        <section className="rounded-2xl border border-violet-500/30 bg-violet-950/20 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Adaptive Recommendations & Approval Queue
          </h3>
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {rec.summary}
                    </span>
                    <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                      {rec.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{rec.reason}</p>
                </div>

                {rec.status === 'pending_approval' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() =>
                        handleAdaptRoadmap({ approve_proposal_id: rec.id })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() =>
                        handleAdaptRoadmap({ dismiss_proposal_id: rec.id })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-60"
                    >
                      <X className="h-3.5 w-3.5" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Agent Execution Timeline ({history.length} steps)
        </h3>
        <div className="space-y-2.5">
          {[...history].reverse().map((item, idx) => (
            <div
              key={`${item.agent_name}-${idx}`}
              className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-violet-400 ring-1 ring-slate-800">
                {item.deterministic ? (
                  <Cpu className="h-4 w-4 text-blue-400" />
                ) : (
                  <Bot className="h-4 w-4 text-violet-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    {item.agent_name}
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span
                      className={`rounded px-2 py-0.5 ${
                        item.deterministic
                          ? 'bg-blue-500/15 text-blue-300'
                          : 'bg-violet-500/15 text-violet-300'
                      }`}
                    >
                      {item.deterministic ? 'Deterministic Engine' : 'Groq LLM'}
                    </span>
                    <span className="font-mono text-slate-500">{item.step}</span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-300">{item.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
