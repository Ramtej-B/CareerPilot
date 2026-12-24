import { Link } from 'react-router-dom'
import { Check, History, Sparkles, X } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

export default function RevisionHistory() {
  const { planResult, versions, isMutating, handleAdaptRoadmap } = useCareer()

  if (!planResult) {
    return (
      <EmptyState
        icon={History}
        title="No plan updates yet"
        description="Once you create a career roadmap, every update and suggested change will appear here."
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

  const pendingProposals = (planResult.adaptation_recommendations || []).filter(
    (r) => r.status === 'pending_approval'
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Plan Update History — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            See how your career plan has adapted over time.
          </p>
        </div>
        <Link
          to="/roadmap"
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          View Roadmap
        </Link>
      </Card>

      {pendingProposals.map((rec) => (
        <NotificationBanner
          key={rec.id}
          tone="warning"
          title={`Suggested change: ${rec.summary}`}
        >
          <p>{rec.reason}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="amber"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ approve_proposal_id: rec.id })}
            >
              <Check className="h-3.5 w-3.5" /> Approve Change
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={isMutating}
              onClick={() => handleAdaptRoadmap({ dismiss_proposal_id: rec.id })}
            >
              <X className="h-3.5 w-3.5" /> Dismiss
            </Button>
          </div>
        </NotificationBanner>
      ))}

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Past Updates ({versions.length})
        </h3>
        {versions.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-slate-400">No updates recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {versions.map((v) => (
              <div key={v.version} className="cp-surface-muted rounded-xl p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="indigo">Update {v.version}</Badge>
                  {v.created_at && (
                    <span className="text-gray-500 dark:text-slate-400">
                      {String(v.created_at).slice(0, 10)}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-gray-800 dark:text-slate-200">
                  {v.adaptation_reason || v.reason || 'Plan updated'}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
