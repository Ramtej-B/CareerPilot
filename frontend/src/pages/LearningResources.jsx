import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink, Search, Sparkles, Upload } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

export default function LearningResources() {
  const { planResult, isMutating, handleIngestRagDocument, handleQueryRag } = useCareer()

  const [docTitle, setDocTitle] = useState('')
  const [docDomain, setDocDomain] = useState('job_description')
  const [docCountry, setDocCountry] = useState('Global')
  const [docUrl, setDocUrl] = useState('')
  const [docContent, setDocContent] = useState('')
  const [ingestMessage, setIngestMessage] = useState('')

  const [queryText, setQueryText] = useState('')
  const [queryResults, setQueryResults] = useState([])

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
      setIngestMessage(`Added "${res.title}" to your personal study library.`)
      setDocTitle('')
      setDocUrl('')
      setDocContent('')
    }
  }

  const onSearch = async (e) => {
    e.preventDefault()
    if (!queryText.trim()) return
    const res = await handleQueryRag(queryText.trim(), 'chromadb', 5)
    if (res?.results) setQueryResults(res.results)
  }

  const roadmapResources = planResult?.learning_resources || []

  return (
    <div className="space-y-6">
      {planResult ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Recommended Resources for {planResult.career_goal}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Curated learning materials matched to the skills in your roadmap.
            </p>
          </div>

          {roadmapResources.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              No resources attached yet. Try searching your study library below.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {roadmapResources.map((res, idx) => (
                <div
                  key={`${res.title}-${idx}`}
                  className="cp-surface-muted flex flex-col justify-between rounded-xl p-4 text-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {res.title}
                      </h3>
                      {res.cost_tier && (
                        <Badge tone={String(res.cost_tier).toLowerCase().includes('free') ? 'green' : 'neutral'}>
                          {res.cost_tier}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-gray-500 dark:text-slate-400">
                      {[res.provider, res.resource_type].filter(Boolean).join(' • ')}
                    </p>
                    {res.notes && (
                      <p className="mt-2 leading-relaxed text-gray-700 dark:text-slate-300">
                        {res.notes}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={res.verified ? 'green' : 'amber'}>
                      {res.verified ? 'Verified source' : 'Suggested resource'}
                    </Badge>
                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No roadmap resources yet"
          description="Create a career roadmap to get learning guides, courses, and articles tailored to your goal."
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Sparkles className="h-4 w-4" />
              Create My Roadmap
            </Link>
          }
        />
      )}

      {/* Search & Add Personal Materials */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Search Study Library
            </h3>
          </div>

          <form onSubmit={onSearch} className="flex gap-2">
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search topics, exam guides, or job skills..."
              className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>

          <div className="space-y-2.5">
            {queryResults.map((item, idx) => (
              <div key={`${item.title}-${idx}`} className="cp-surface-muted rounded-xl p-3 text-xs">
                <p className="font-semibold text-gray-900 dark:text-gray-100">{item.title}</p>
                <p className="mt-1 text-gray-600 dark:text-slate-300">{item.snippet}</p>
              </div>
            ))}
            {queryResults.length === 0 && (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Enter a topic above to discover relevant study notes and guides.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <form onSubmit={onIngest} className="space-y-3">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Add a Job Description or Syllabus
              </h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Save your own study material so CareerPilot can reference it when helping you prepare.
            </p>

            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Title (e.g., Data Analyst Syllabus)"
              required
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={docDomain}
                onChange={(e) => setDocDomain(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              >
                <option value="job_description">Job Description</option>
                <option value="syllabus">Course Syllabus</option>
                <option value="regulatory">Exam / License Guide</option>
                <option value="study_notes">Study Notes</option>
              </select>
              <input
                type="text"
                value={docCountry}
                onChange={(e) => setDocCountry(e.target.value)}
                placeholder="Region (e.g., India, Global)"
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
            </div>

            <input
              type="url"
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              placeholder="Optional link"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />

            <textarea
              rows={4}
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              placeholder="Paste the content you want to save..."
              required
              className="w-full rounded-xl border border-gray-200 bg-white p-3 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />

            {ingestMessage && <NotificationBanner tone="success">{ingestMessage}</NotificationBanner>}

            <Button type="submit" disabled={isMutating} className="w-full">
              <Upload className="h-3.5 w-3.5" />
              Save to Study Library
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
