import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  FileText,
  Trash2,
} from 'lucide-react'
import { Button, Card, EmptyState, NotificationBanner, Skeleton } from './ui'

export default function PlanViewer({
  planResult,
  isGenerating,
  error,
  onClear,
  showFullPageLink = false,
  emptyAction = null,
}) {
  const [copied, setCopied] = useState(false)

  const planText = planResult?.plan || planResult?.markdown_plan || ''

  const handleCopy = async () => {
    if (!planText) return
    try {
      await navigator.clipboard.writeText(planText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleDownload = () => {
    if (!planText) return
    const blob = new Blob([planText], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(planResult?.career_goal || 'career-roadmap').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (isGenerating) {
    return (
      <Card padding="p-6" className="space-y-4">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    )
  }

  if (error) {
    return (
      <NotificationBanner tone="error" title="Could not load roadmap">
        {error}
      </NotificationBanner>
    )
  }

  if (!planResult || !planText) {
    return (
      <EmptyState
        icon={FileText}
        title="No roadmap to display yet"
        description="Once you create your career plan, the complete readable guide will appear here."
        action={emptyAction}
      />
    )
  }

  return (
    <Card padding="p-0" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-slate-800">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-gray-900 dark:text-gray-100">
            {planResult.career_goal}
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Full readable roadmap guide
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
            Download
          </Button>
          {showFullPageLink && (
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
            >
              Open Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {onClear && (
            <Button variant="ghost" size="sm" onClick={onClear} title="Clear current view">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      <div className="cp-markdown p-6">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            table: ({ ...props }) => (
              <div className="cp-table-wrap">
                <table {...props} />
              </div>
            ),
          }}
        >
          {planText}
        </ReactMarkdown>
      </div>
    </Card>
  )
}
