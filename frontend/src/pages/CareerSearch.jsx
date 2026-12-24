import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Compass, FolderOpen, Loader2, RefreshCw, Search } from 'lucide-react'
import CareerForm from '../components/CareerForm'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card } from '../components/ui'

export default function CareerSearch() {
  const navigate = useNavigate()
  const { planResult, savedRoadmaps, isMutating, loadRoadmapById, handleAdaptRoadmap } = useCareer()

  const [pivotGoal, setPivotGoal] = useState('')
  const [searchFilter, setSearchFilter] = useState('')

  const filteredSaved = (savedRoadmaps || []).filter((rm) =>
    rm.career_goal?.toLowerCase().includes(searchFilter.trim().toLowerCase())
  )

  const onPivotSubmit = async (e) => {
    e.preventDefault()
    if (!pivotGoal.trim() || !planResult?.roadmap_id) return
    await handleAdaptRoadmap({
      event_type: 'career_pivot_request',
      career_goal: pivotGoal.trim(),
    })
    setPivotGoal('')
    navigate('/revision-history')
  }

  return (
    <div className="space-y-6">
      <Card padding="p-5">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            My Careers
          </h2>
        </div>
        <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
          Create a new career roadmap, explore a different direction, or switch between your saved plans.
        </p>
      </Card>

      {planResult && (
        <Card className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Thinking about changing direction from &ldquo;{planResult.career_goal}&rdquo;?
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Submit a new career idea to review the suggested switch before updating your roadmap.
            </p>
          </div>
          <form onSubmit={onPivotSubmit} className="flex flex-wrap gap-2.5">
            <input
              type="text"
              value={pivotGoal}
              onChange={(e) => setPivotGoal(e.target.value)}
              placeholder="e.g., Product Manager or Cybersecurity Analyst"
              className="min-w-[220px] flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />
            <Button type="submit" variant="soft" disabled={isMutating || !pivotGoal.trim()}>
              {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Suggest Career Switch
            </Button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CareerForm onSuccess={() => navigate('/roadmap')} />
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Saved Career Plans
                </h3>
              </div>
              <Badge tone="neutral">{filteredSaved.length}</Badge>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search saved plans..."
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
            </div>

            {filteredSaved.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-5 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
                No saved plans yet. Use the form to create your first personalized roadmap.
              </p>
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {filteredSaved.map((rm) => {
                  const isCurrent = planResult?.roadmap_id === rm.roadmap_id
                  return (
                    <button
                      key={rm.roadmap_id}
                      type="button"
                      onClick={async () => {
                        await loadRoadmapById(rm.roadmap_id)
                        navigate('/roadmap')
                      }}
                      className={[
                        'flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors',
                        isCurrent
                          ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-500/40 dark:bg-indigo-500/15'
                          : 'border-gray-200 bg-gray-50/50 hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700',
                      ].join(' ')}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                          {rm.career_goal}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                          {rm.updated_at ? `Updated ${String(rm.updated_at).slice(0, 10)}` : 'Saved plan'}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-gray-400" />
                    </button>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
