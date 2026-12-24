import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink, Sparkles, Upload } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

export default function LearningResources() {
  const { planResult, isMutating, handleIngestRagDocument } = useCareer()

  const [docTitle, setDocTitle] = useState('')
  const [docDomain, setDocDomain] = useState('job_description')
  const [docCountry, setDocCountry] = useState('Global')
  const [docUrl, setDocUrl] = useState('')
  const [docContent, setDocContent] = useState('')
  const [ingestMessage, setIngestMessage] = useState('')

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
      setIngestMessage(`Added "${res.title}" to your learning materials.`)
      setDocTitle('')
      setDocUrl('')
      setDocContent('')
    }
  }

  const roadmapResources = planResult?.learning_resources || []

  return (
    <div className="space-y-6">
      {/* Active Roadmap Recommended Resources */}
      {planResult ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Recommended Resources for {planResult.career_goal}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Learning materials linked directly to your current roadmap.
            </p>
          </div>

          {roadmapResources.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              No resources are linked to this roadmap yet. You can add your own syllabus or study notes below.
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
                        <Badge
                          tone={
                            String(res.cost_tier).toLowerCase().includes('free')
                              ? 'green'
                              : 'neutral'
                          }
                        >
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
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200/70 pt-3 dark:border-slate-700/70">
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
                        Open Resource <ExternalLink className="h-3 w-3" />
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
          title="Want tailored roadmap resources?"
          description="Create a career roadmap to receive a curated list of materials linked to your daily study plan."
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

      {/* Add Personal Study Material */}
      <Card>
        <form onSubmit={onIngest} className="space-y-3">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Add Your Own Syllabus or Notes
            </h3>
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Save a job description, syllabus, or study guide so CareerPilot can use it when generating and updating your roadmap.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Title (e.g., UPSC Mains Notes)"
              required
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />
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
            placeholder="Optional source link"
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
          />

          <textarea
            rows={4}
            value={docContent}
            onChange={(e) => setDocContent(e.target.value)}
            placeholder="Paste your study notes, syllabus, or document text..."
            required
            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
          />

          {ingestMessage && <NotificationBanner tone="success">{ingestMessage}</NotificationBanner>}

          <div className="flex justify-end">
            <Button type="submit" disabled={isMutating}>
              <Upload className="h-3.5 w-3.5" />
              Save Material
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
