import { useState } from 'react'
import { Cpu, Database, RefreshCw, Sliders } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function Settings() {
  const {
    planResult,
    backendStatus,
    formValues,
    setFormValues,
    isMutating,
    lastAdaptationNotice,
    refreshHealth,
    handleAdaptRoadmap,
  } = useCareer()

  const [newHours, setNewHours] = useState(
    String(planResult?.study_hours || formValues.studyHours || 2)
  )
  const [newDuration, setNewDuration] = useState(
    String(planResult?.duration || formValues.duration || 30)
  )

  const onApplySchedule = async (e) => {
    e.preventDefault()
    if (!planResult?.roadmap_id) return
    await handleAdaptRoadmap({
      event_type: 'schedule_change',
      study_hours: Number(newHours),
      duration: Number(newDuration),
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {lastAdaptationNotice && (
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-200">
          {lastAdaptationNotice}
        </div>
      )}

      {/* Active Roadmap Schedule Adaptation */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-violet-400" />
          <h2 className="text-base font-semibold text-white">
            Schedule & Adaptation Controls
          </h2>
        </div>

        {planResult ? (
          <form onSubmit={onApplySchedule} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Daily Study Hours
              </label>
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                max="1825"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isMutating}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                Adapt Active Roadmap
              </button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-slate-400">
            Generate or load a roadmap first to adapt its active study hours or deadline.
          </p>
        )}
      </section>

      {/* Default RAG Engine Preference */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-white">
            Default RAG Retrieval Engine
          </h2>
        </div>
        <select
          value={formValues.ragEngine}
          onChange={(e) =>
            setFormValues((prev) => ({ ...prev, ragEngine: e.target.value }))
          }
          className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
        >
          <option value="chromadb">ChromaDB (Primary Persistent Vector DB)</option>
          <option value="faiss">FAISS (Similarity Search Index)</option>
          <option value="hybrid">Hybrid (ChromaDB + FAISS)</option>
        </select>
      </section>

      {/* Backend Model & Architecture Diagnostics (no API keys exposed) */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">
              Backend AI & Storage Diagnostics
            </h2>
          </div>
          <button
            type="button"
            onClick={refreshHealth}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-slate-400">API Base URL</p>
            <p className="mt-1 font-mono text-white">{backendStatus.apiUrl}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-slate-400">Primary Reasoning Model</p>
            <p className="mt-1 font-mono text-violet-300">
              {backendStatus.details?.models?.reasoning || 'openai/gpt-oss-120b'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-slate-400">Fast Generation Model</p>
            <p className="mt-1 font-mono text-blue-300">
              {backendStatus.details?.models?.fast || 'openai/gpt-oss-20b'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-slate-400">Embedding & Persistence</p>
            <p className="mt-1 font-mono text-emerald-300">
              {backendStatus.details?.embedding_model || 'sentence-transformers/all-MiniLM-L6-v2'} • SQLite3
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
