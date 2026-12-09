import { Link } from 'react-router-dom'
import { Check, History, Sparkles, X } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function RevisionHistory() {
  const { planResult, versions, isMutating, handleAdaptRoadmap } = useCareer()

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <History className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Roadmap Revision History
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a roadmap first to track versioned adaptations, reasons for each change, and pending approval requests.
        </p>
        <Link
          to="/career-search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Generate Roadmap
        </Link>
      </div>
    )
  }

  const pendingProposals = (planResult.adaptation_recommendations || []).filter(
    (r) => r.status === 'pending_approval'
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Roadmap Revision History — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Current Version: v{planResult.version || 1} • Persisted in SQLite3 with full audit trail.
          </p>
        </div>
        <Link
          to="/roadmap"
          className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-violet-500/40"
        >
          View Active Roadmap
        </Link>
      </div>

      {pendingProposals.length > 0 && (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-amber-200">
            Pending User Approval ({pendingProposals.length})
          </h3>
          {pendingProposals.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">{rec.summary}</p>
                <p className="mt-1 text-xs text-slate-400">{rec.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAdaptRoadmap({ approve_proposal_id: rec.id })}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve Change
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAdaptRoadmap({ dismiss_proposal_id: rec.id })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" />
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Version Audit Log ({versions.length})
        </h3>
        {versions.length === 0 ? (
          <p className="text-xs text-slate-400">No revisions recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {versions.map((v) => (
              <div
                key={v.version}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                    Version {v.version}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {v.created_at || 'Recorded'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-200">{v.reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
