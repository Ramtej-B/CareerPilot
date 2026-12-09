import { useEffect, useState } from 'react'
import {
  BookOpen,
  Database,
  ExternalLink,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'

export default function LearningResources() {
  const {
    planResult,
    ragStatus,
    isMutating,
    refreshRagStatus,
    handleIngestRagDocument,
    handleQueryRag,
  } = useCareer()

  const [docTitle, setDocTitle] = useState('')
  const [docDomain, setDocDomain] = useState('job_description')
  const [docCountry, setDocCountry] = useState('Global')
  const [docUrl, setDocUrl] = useState('')
  const [docContent, setDocContent] = useState('')
  const [ingestMessage, setIngestMessage] = useState('')

  const [queryText, setQueryText] = useState('')
  const [queryEngine, setQueryEngine] = useState('chromadb')
  const [queryResults, setQueryResults] = useState([])

  useEffect(() => {
    refreshRagStatus()
  }, [refreshRagStatus])

  const onIngest = async (e) => {
    e.preventDefault()
    if (!docTitle.trim() || !docContent.trim()) return
    setIngestMessage('')
    const res = await handleIngestRagDocument({
      title: docTitle.trim(),
      content: docContent.trim(),
      source_url: docUrl.trim(),
      geographical_applicability: docCountry.trim() || 'Global',
      domain: docDomain,
      verified: Boolean(docUrl.trim()),
    })
    if (res) {
      setIngestMessage(
        `Indexed "${res.title}" (${res.chunks_indexed} chunks) into ChromaDB & FAISS.`
      )
      setDocTitle('')
      setDocUrl('')
      setDocContent('')
    }
  }

  const onSearch = async (e) => {
    e.preventDefault()
    if (!queryText.trim()) return
    const res = await handleQueryRag(queryText.trim(), queryEngine, 5)
    if (res?.results) {
      setQueryResults(res.results)
    }
  }

  const roadmapResources = planResult?.learning_resources || []
  const citations = planResult?.source_references || []

  return (
    <div className="space-y-6">
      {/* Dual Vector RAG Engine Status */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">ChromaDB Vector Store</span>
            <Database className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-1 text-xl font-semibold text-white">
            {ragStatus?.chromadb?.chunks ?? '—'} chunks
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {ragStatus?.chromadb?.available ? 'Persistent ChromaDB active' : 'Initializing...'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">FAISS Similarity Index</span>
            <Database className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-1 text-xl font-semibold text-white">
            {ragStatus?.faiss?.vectors ?? '—'} vectors
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Alternative inner-product FAISS retrieval
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Embedding Model</span>
            <BookOpen className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-white">
            {ragStatus?.embedding?.model || 'sentence-transformers/all-MiniLM-L6-v2'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {ragStatus?.documents_count ?? 0} registered knowledge documents
          </p>
        </div>
      </div>

      {/* Active Roadmap Resources & Citations */}
      {planResult && (
        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
          <h2 className="text-base font-semibold text-white">
            Resources & Citations for {planResult.career_goal}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {roadmapResources.map((res, idx) => (
              <div
                key={`${res.title}-${idx}`}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-white">{res.title}</span>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium ${
                      res.verified
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {res.verified ? 'Verified RAG' : 'Unverified Guidance'}
                  </span>
                </div>
                <p className="mt-1 text-slate-400">
                  {res.provider} • {res.resource_type} • {res.cost_tier}
                </p>
                {res.notes && <p className="mt-2 text-slate-300">{res.notes}</p>}
                {res.url && (
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-blue-400 underline"
                  >
                    Open Source <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>

          {citations.length > 0 && (
            <div className="mt-5 border-t border-slate-800 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Retrieved Source Metadata
              </p>
              <div className="mt-2 space-y-2">
                {citations.map((src, i) => (
                  <div
                    key={`${src.title}-${i}`}
                    className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-white">{src.title}</span>
                      <span className="text-[11px] text-slate-400">
                        {src.geographical_applicability} • Retrieved {src.retrieval_date} •{' '}
                        {src.engine}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-400">{src.snippet}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Upload Job Description or Learning Material + Query Tester */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={onIngest}
          className="space-y-3 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5"
        >
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-white">
              Ingest Job Description or Study Material
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Documents are embedded with Hugging Face <code className="text-violet-300">all-MiniLM-L6-v2</code> and indexed into both ChromaDB and FAISS.
          </p>

          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Document title (e.g., Senior Robotics Engineer JD)"
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            required
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={docDomain}
              onChange={(e) => setDocDomain(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            >
              <option value="job_description">Job Description</option>
              <option value="syllabus">Official Syllabus / Curriculum</option>
              <option value="regulatory">Licensing / Regulatory Guide</option>
              <option value="study_notes">Learning Notes</option>
            </select>
            <input
              type="text"
              value={docCountry}
              onChange={(e) => setDocCountry(e.target.value)}
              placeholder="Region (e.g., India, Global)"
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            />
          </div>

          <input
            type="url"
            value={docUrl}
            onChange={(e) => setDocUrl(e.target.value)}
            placeholder="Optional source URL"
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
          />

          <textarea
            rows={5}
            value={docContent}
            onChange={(e) => setDocContent(e.target.value)}
            placeholder="Paste job requirements, licensing criteria, or course syllabus..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-white"
            required
          />

          {ingestMessage && (
            <p className="text-xs text-emerald-300">{ingestMessage}</p>
          )}

          <button
            type="submit"
            disabled={isMutating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            Index into ChromaDB & FAISS
          </button>
        </form>

        {/* Semantic Query Tester */}
        <div className="space-y-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">
              Test Semantic Retrieval (ChromaDB vs FAISS)
            </h3>
          </div>

          <form onSubmit={onSearch} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g., DGCA medical and flight hours India"
              className="min-w-[180px] flex-1 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            />
            <select
              value={queryEngine}
              onChange={(e) => setQueryEngine(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white"
            >
              <option value="chromadb">ChromaDB</option>
              <option value="faiss">FAISS</option>
              <option value="hybrid">Hybrid</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Search
            </button>
          </form>

          <div className="space-y-2">
            {queryResults.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{item.title}</span>
                  <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-violet-300">
                    <ShieldCheck className="h-3 w-3" />
                    {item.engine}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{item.snippet}</p>
              </div>
            ))}
            {queryResults.length === 0 && (
              <p className="text-xs text-slate-500">
                Run a semantic search to inspect retrieved knowledge passages and citations.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
