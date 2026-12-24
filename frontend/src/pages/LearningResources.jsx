import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Button, Card, EmptyState, NotificationBanner } from '../components/ui'

const RESOURCE_TYPES = [
  'All',
  'Textbook',
  'Course',
  'Official Documentation',
  'Article',
  'Tutorial',
  'PDF',
  'Video',
  'Exam Paper',
  'Research Paper',
]

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced']
const COST_OPTIONS = ['All', 'Free']
const LANGUAGES = ['All', 'English']

const RELEVANCE_TONE = {
  'Highly relevant': 'green',
  Relevant: 'indigo',
  Related: 'neutral',
}

export default function LearningResources() {
  const { planResult, formValues, isMutating, handleIngestRagDocument, handleQueryRag } = useCareer()

  // Search & context filters
  const [queryText, setQueryText] = useState('')
  const [scope, setScope] = useState(planResult?.career_goal ? 'active_career' : 'all_careers')
  const [subject, setSubject] = useState('')
  const [resourceType, setResourceType] = useState('All')
  const [difficultyLevel, setDifficultyLevel] = useState('All')
  const [costTier, setCostTier] = useState('All')
  const [language, setLanguage] = useState('All')

  // Search state
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [searchMessage, setSearchMessage] = useState('')
  const [fallbackTriggered, setFallbackTriggered] = useState(false)
  const [webSearchAvailable, setWebSearchAvailable] = useState(true)
  const [queryResults, setQueryResults] = useState([])
  const lastSearchKeyRef = useRef('')

  // Add personal material state
  const [docTitle, setDocTitle] = useState('')
  const [docDomain, setDocDomain] = useState('job_description')
  const [docCountry, setDocCountry] = useState('Global')
  const [docUrl, setDocUrl] = useState('')
  const [docContent, setDocContent] = useState('')
  const [ingestMessage, setIngestMessage] = useState('')

  const activeCareer = planResult?.career_goal || formValues.careerGoal || ''
  const activeCountry =
    planResult?.user_profile?.target_country || formValues.targetCountry || ''
  const activeProficiency =
    planResult?.user_profile?.proficiency_level || formValues.proficiencyLevel || ''

  const runSearch = async (e, overrideScope) => {
    if (e) e.preventDefault()
    const clean = queryText.trim()
    if (!clean) return

    const useScope = overrideScope || scope
    const context = {
      career_goal: useScope === 'active_career' ? activeCareer : '',
      country: activeCountry,
      subject: subject.trim(),
      proficiency: activeProficiency,
      language: language === 'All' ? '' : language,
      resource_type: resourceType === 'All' ? '' : resourceType,
      difficulty_level: difficultyLevel === 'All' ? '' : difficultyLevel,
      cost_tier: costTier === 'All' ? '' : costTier,
      scope: useScope,
      allow_web_search: true,
    }

    const dedupKey = JSON.stringify({ clean, context })
    if (isSearching && lastSearchKeyRef.current === dedupKey) return
    lastSearchKeyRef.current = dedupKey

    setIsSearching(true)
    setHasSearched(true)
    setSearchMessage('')

    const res = await handleQueryRag(clean, 'hybrid', 6, context)
    setIsSearching(false)

    if (res) {
      setQueryResults(Array.isArray(res.results) ? res.results : [])
      setFallbackTriggered(Boolean(res.fallback_triggered))
      setWebSearchAvailable(res.web_search_available !== false)
      setSearchMessage(res.message || '')
    } else {
      setQueryResults([])
      setFallbackTriggered(false)
      setSearchMessage('Search is temporarily unavailable. Please try again shortly.')
    }
  }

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

  const roadmapResources = planResult?.learning_resources || []

  const selectCls =
    'rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200'

  return (
    <div className="space-y-6">
      {/* Study Library Search */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Study Library
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Find reliable textbooks, courses, official guides, and articles relevant to your topic
              {scope === 'active_career' && activeCareer ? ` and ${activeCareer}` : ''}.
            </p>
          </div>

          {activeCareer && (
            <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setScope('active_career')}
                className={[
                  'rounded-lg px-3 py-1 font-medium transition-colors',
                  scope === 'active_career'
                    ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-slate-400',
                ].join(' ')}
              >
                For {activeCareer.length > 22 ? `${activeCareer.slice(0, 21)}…` : activeCareer}
              </button>
              <button
                type="button"
                onClick={() => setScope('all_careers')}
                className={[
                  'rounded-lg px-3 py-1 font-medium transition-colors',
                  scope === 'all_careers'
                    ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-gray-600 hover:text-gray-900 dark:text-slate-400',
                ].join(' ')}
              >
                All Careers
              </button>
            </div>
          )}
        </div>

        <form onSubmit={runSearch} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search for a topic (e.g., GIS for Public Administration, Linear Algebra, Exposure Triangle)"
              className="min-w-[240px] flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
            />
            <Button type="submit" disabled={isSearching || !queryText.trim()}>
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Search
                </>
              )}
            </Button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (optional)"
              aria-label="Filter by subject"
              className={selectCls}
            />
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              aria-label="Filter by resource type"
              className={selectCls}
            >
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All types' : t}
                </option>
              ))}
            </select>
            <select
              value={difficultyLevel}
              onChange={(e) => setDifficultyLevel(e.target.value)}
              aria-label="Filter by difficulty level"
              className={selectCls}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All levels' : d}
                </option>
              ))}
            </select>
            <select
              value={costTier}
              onChange={(e) => setCostTier(e.target.value)}
              aria-label="Filter by cost"
              className={selectCls}
            >
              {COST_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'Free & paid' : 'Free only'}
                </option>
              ))}
            </select>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Filter by language"
              className={selectCls}
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l === 'All' ? 'All languages' : l}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Search Status & Results */}
        {isSearching && (
          <div className="cp-surface-muted flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm text-gray-600 dark:text-slate-300">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>
              We&apos;re checking our library and searching additional educational sources if needed...
            </span>
          </div>
        )}

        {!isSearching && hasSearched && queryResults.length === 0 && (
          <NotificationBanner tone="info" title="No suitable study materials found">
            <p>
              {searchMessage ||
                (fallbackTriggered && !webSearchAvailable
                  ? 'No suitable study materials were found in our library, and additional web search is currently unavailable.'
                  : 'We could not find study materials that match your query. Try simpler keywords or switch to All Careers.')}
            </p>
            {scope === 'active_career' && (
              <button
                type="button"
                onClick={() => {
                  setScope('all_careers')
                  runSearch(null, 'all_careers')
                }}
                className="mt-2 font-semibold text-indigo-700 underline dark:text-indigo-300"
              >
                Search across all careers instead
              </button>
            )}
          </NotificationBanner>
        )}

        {!isSearching && queryResults.length > 0 && (
          <div className="space-y-3">
            {searchMessage && (
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400">
                {searchMessage}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {queryResults.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="cp-surface-muted flex flex-col justify-between rounded-xl p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {item.resource_type && <Badge tone="neutral">{item.resource_type}</Badge>}
                        {item.difficulty_level && <Badge tone="neutral">{item.difficulty_level}</Badge>}
                        {item.cost_tier && item.cost_tier !== 'Unverified' && (
                          <Badge tone={item.cost_tier.toLowerCase() === 'free' ? 'green' : 'amber'}>
                            {item.cost_tier}
                          </Badge>
                        )}
                      </div>
                      {item.relevance_label && (
                        <Badge tone={RELEVANCE_TONE[item.relevance_label] || 'neutral'}>
                          {item.relevance_label}
                        </Badge>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {item.title}
                    </h3>
                    {item.publisher && (
                      <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-slate-400">
                        {item.publisher}
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-gray-700 dark:text-slate-300">
                      {item.description || item.snippet}
                    </p>
                    {item.why_relevant && (
                      <p className="mt-2 rounded-lg bg-indigo-50/70 px-2.5 py-1.5 text-[11px] text-indigo-800 dark:bg-indigo-500/12 dark:text-indigo-200">
                        <strong className="font-semibold">Why it fits:</strong> {item.why_relevant}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-200/70 pt-3 text-xs dark:border-slate-700/70">
                    <span className="text-gray-500 dark:text-slate-400">
                      {item.geographical_applicability || 'Global'}
                    </span>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                      >
                        Open Resource
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400 dark:text-slate-500">Study guide</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Active Roadmap Recommended Resources */}
      {planResult ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Recommended Resources for {planResult.career_goal}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Learning materials linked directly to your current roadmap.
            </p>
          </div>

          {roadmapResources.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              No resources linked yet. Use the Study Library search above to find materials.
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
            Save a job description, syllabus, or study guide to include it in your Study Library searches.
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
              Save to Study Library
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
