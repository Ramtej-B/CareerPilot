import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Copy,
  Download,
  FileJson,
  Sparkles,
  Trash2,
} from 'lucide-react'

const MARKDOWN_COMPONENTS = {
  table({ children, ...props }) {
    return (
      <div className="cp-table-wrap">
        <table {...props}>{children}</table>
      </div>
    )
  },
}

function slugifyFilename(value) {
  return (value || 'career-roadmap')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function PlanLoadingSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-6 shadow-xl shadow-black/30">
      <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 ring-1 ring-violet-500/30">
            <Sparkles className="h-5 w-5 animate-pulse text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Orchestrating Multi-Agent Career Pipeline
            </h3>
            <p className="text-xs text-slate-400">
              Running Student Profile, RAG Retrieval, Career Research, Skill Discovery, Gap Analysis, and Validation...
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-violet-400" />
          LangGraph Running
        </span>
      </div>

      <div className="space-y-4">
        <div className="animate-shimmer h-7 w-2/3 rounded-lg" />
        <div className="animate-shimmer h-4 w-full rounded-md" />
        <div className="animate-shimmer h-4 w-5/6 rounded-md" />
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="animate-shimmer h-16 rounded-xl" />
          <div className="animate-shimmer h-16 rounded-xl" />
          <div className="animate-shimmer h-16 rounded-xl" />
        </div>
        <div className="space-y-2.5 pt-2">
          <div className="animate-shimmer h-5 w-1/3 rounded-md" />
          <div className="animate-shimmer h-28 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export default function PlanViewer({
  planResult,
  isGenerating = false,
  error = '',
  onClear,
  showFullPageLink = false,
  emptyAction = null,
}) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')

  const handleCopy = async () => {
    if (!planResult?.plan) return
    setCopyError('')
    try {
      await navigator.clipboard.writeText(planResult.plan)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopyError('Clipboard access was denied. Try downloading the Markdown file.')
    }
  }

  const handleDownload = (ext = 'md') => {
    if (!planResult) return
    const baseName = slugifyFilename(planResult.career_goal)
    const content =
      ext === 'json'
        ? JSON.stringify(planResult, null, 2)
        : planResult.plan || ''
    const mime =
      ext === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/markdown;charset=utf-8'

    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${baseName}-roadmap.${ext}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (isGenerating) return <PlanLoadingSkeleton />

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 shadow-xl shadow-black/25">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-rose-100">
              Unable to Process Career Roadmap Request
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-rose-200/90">
              {error}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (!planResult) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/60 p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-blue-500/15 text-violet-300 ring-1 ring-violet-500/25">
          <Compass className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-white">
          No Career Roadmap Generated Yet
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Enter any profession, skill, or natural language goal on the left to generate a structured AI roadmap with dependency graphs, skill gap scores, and RAG citations.
        </p>
        {emptyAction && <div className="mt-5">{emptyAction}</div>}
      </div>
    )
  }

  const isIncomplete =
    Boolean(planResult.finish_reason) && planResult.finish_reason !== 'stop'
  const totalHours =
    Number(planResult.study_hours || 0) * Number(planResult.duration || 0)

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 shadow-xl shadow-black/30">
      <div className="border-b border-slate-800/80 bg-slate-900/50 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/25">
                v{planResult.version || 1} • Structured + Markdown
              </span>
              {planResult.career_profile?.is_regulated_profession && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-500/30">
                  Regulated Profession
                </span>
              )}
            </div>
            <h2 className="mt-1.5 truncate text-xl font-semibold tracking-tight text-white">
              {planResult.career_goal}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-violet-400" />
                {planResult.study_hours} hrs/day
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-blue-400" />
                {planResult.duration} days ({totalHours} total hrs)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showFullPageLink && (
              <Link
                to="/roadmap"
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-500/20"
              >
                Interactive View
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  Copy .md
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/15 px-3 py-2 text-xs font-medium text-blue-200 hover:bg-blue-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              .md
            </button>

            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              title="Download structured JSON schema"
            >
              <FileJson className="h-3.5 w-3.5 text-violet-400" />
              JSON
            </button>

            {typeof onClear === 'function' && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                aria-label="Clear active roadmap"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {copyError && <p className="mt-2 text-xs text-rose-400">{copyError}</p>}
      </div>

      {isIncomplete && (
        <div className="flex items-start gap-3 border-b border-amber-500/25 bg-amber-500/10 px-5 py-3.5 text-xs text-amber-200 sm:px-6">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-100">
              Response may be incomplete (finish reason: {planResult.finish_reason})
            </p>
            <p className="mt-0.5 text-amber-200/85">
              One or more model calls stopped before natural completion. Review sections carefully or regenerate.
            </p>
          </div>
        </div>
      )}

      <div className="p-5 sm:p-6 lg:p-7">
        <div className="cp-markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={MARKDOWN_COMPONENTS}
          >
            {planResult.plan}
          </ReactMarkdown>
        </div>
      </div>
    </article>
  )
}
