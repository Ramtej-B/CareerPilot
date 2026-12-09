import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Compass,
  FolderOpen,
  Loader2,
  Search,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import CareerForm from '../components/CareerForm'
import { useCareer } from '../context/CareerContext'

export default function CareerSearch() {
  const navigate = useNavigate()
  const {
    planResult,
    savedRoadmaps,
    isMutating,
    loadRoadmapById,
    handleAdaptRoadmap,
  } = useCareer()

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
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-violet-400" />
          <h2 className="text-lg font-semibold text-white">
            Universal Career & Skill Search
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Enter any profession, interdisciplinary role, regulated career, or specific skill goal in natural language. CareerPilot dynamically researches requirements and builds a personalized RAG-grounded roadmap.
        </p>
      </div>

      {planResult && (
        <section className="rounded-2xl border border-violet-500/30 bg-violet-950/20 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Propose Career Pivot from &ldquo;{planResult.career_goal}&rdquo;
              </h3>
              <p className="text-xs text-slate-400">
                Requesting a major career change creates an adaptation proposal for your approval before regenerating.
              </p>
            </div>
          </div>
          <form onSubmit={onPivotSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={pivotGoal}
              onChange={(e) => setPivotGoal(e.target.value)}
              placeholder="e.g., Quantum Computing Engineer or AI Product Manager"
              className="flex-1 min-w-[240px] rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={isMutating || !pivotGoal.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Propose Career Pivot
            </button>
          </form>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CareerForm />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-blue-400" />
                <h3 className="text-sm font-semibold text-white">
                  Saved Career Roadmaps
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                {filteredSaved.length} total
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter saved roadmaps..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>

            {filteredSaved.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
                No saved roadmaps match your filter yet. Generate one using the form.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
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
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        isCurrent
                          ? 'border-violet-500/50 bg-violet-500/10'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {rm.career_goal}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          v{rm.current_version} • {rm.updated_at?.slice(0, 10) || 'Saved'}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
