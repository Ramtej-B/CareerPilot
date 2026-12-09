import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, RefreshCw, Sparkles, User, Wifi, WifiOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCareer } from '../context/CareerContext'

const ROUTE_META = {
  '/': {
    title: 'Universal Career Planning Dashboard',
    subtitle: 'Enter any profession or natural language goal to orchestrate a personalized LangGraph roadmap.',
  },
  '/career-search': {
    title: 'Universal Career & Skill Search',
    subtitle: 'Explore any profession, pivot your target career, or load saved roadmaps.',
  },
  '/profile': {
    title: 'Student Profile & Onboarding',
    subtitle: 'Manage your background, constraints, existing skills, and study commitment.',
  },
  '/roadmap': {
    title: 'Interactive Career Roadmap',
    subtitle: 'Explore dependency graphs, adaptive phases, daily tasks, and revision history.',
  },
  '/skill-graph': {
    title: 'Skill Dependency Graph',
    subtitle: 'Inspect topological prerequisite ordering and unlocked competencies.',
  },
  '/skill-gap': {
    title: 'Skill Gap Analysis',
    subtitle: 'Deterministic comparison of your current competencies against target role requirements.',
  },
  '/study-planner': {
    title: 'Daily Study Planner',
    subtitle: 'Manage daily tasks, weekly deliverables, and adaptive deadline shifts.',
  },
  '/skill-assessment': {
    title: 'Skill Gap & Competency Assessment',
    subtitle: 'Deterministic deficit analysis paired with verified quizzes and practical checks.',
  },
  '/progress-tracker': {
    title: 'Progress Analytics & Tracker',
    subtitle: 'Log tasks, simulate schedule changes, and inspect closed-loop roadmap adaptations.',
  },
  '/learning-resources': {
    title: 'Grounded Learning & RAG Knowledge Base',
    subtitle: 'Browse cited resources and manage ChromaDB / FAISS reference documents.',
  },
  '/ai-mentor': {
    title: 'AI Career Mentor',
    subtitle: 'Context-aware coaching grounded in your roadmap, progress, and RAG citations.',
  },
  '/agent-activity': {
    title: 'Multi-Agent Activity & Approvals',
    subtitle: 'Inspect LangGraph execution history and approve or dismiss adaptive recommendations.',
  },
  '/revision-history': {
    title: 'Roadmap Revision History',
    subtitle: 'Audit versioned roadmap updates and review pending major adaptations.',
  },
  '/mock-interviews': {
    title: 'Role-Specific Practical & Interview Prep',
    subtitle: 'Practice rubric-evaluated scenarios tailored to your target profession.',
  },
  '/settings': {
    title: 'Workspace & Adaptation Settings',
    subtitle: 'Adjust study pacing, select RAG retrieval engines, and switch saved roadmaps.',
  },
}

export default function Header({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { backendStatus, refreshHealth, planResult } = useCareer()

  const meta = ROUTE_META[pathname] || {
    title: 'CareerPilot',
    subtitle: 'Continuously adapts your career-preparation plan.',
  }

  const isConnected = backendStatus.state === 'connected'
  const isChecking = backendStatus.state === 'checking'

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 transition-colors hover:border-slate-700 hover:text-white lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-400 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {planResult && pathname !== '/roadmap' && (
            <Link
              to="/roadmap"
              className="hidden items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-500/20 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Interactive Roadmap
            </Link>
          )}

          <div
            className={[
              'flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors',
              isConnected
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : isChecking
                  ? 'border-blue-500/25 bg-blue-500/10 text-blue-300'
                  : 'border-rose-500/25 bg-rose-500/10 text-rose-300',
            ].join(' ')}
            title={`${backendStatus.apiUrl} — ${backendStatus.message}`}
          >
            <span className="relative flex h-2 w-2">
              {(isConnected || isChecking) && (
                <span
                  className={[
                    'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
                    isConnected ? 'bg-emerald-400' : 'bg-blue-400',
                  ].join(' ')}
                />
              )}
              <span
                className={[
                  'relative inline-flex h-2 w-2 rounded-full',
                  isConnected
                    ? 'bg-emerald-400'
                    : isChecking
                      ? 'bg-blue-400'
                      : 'bg-rose-400',
                ].join(' ')}
              />
            </span>

            {isConnected ? (
              <Wifi className="hidden h-3.5 w-3.5 sm:block" />
            ) : !isChecking ? (
              <WifiOff className="hidden h-3.5 w-3.5 sm:block" />
            ) : null}

            <span className="whitespace-nowrap">
              {isConnected
                ? 'API Connected'
                : isChecking
                  ? 'Checking API...'
                  : 'API Offline'}
            </span>

            <button
              type="button"
              onClick={refreshHealth}
              disabled={isChecking}
              className="ml-0.5 rounded-md p-0.5 text-current/75 transition-colors hover:bg-white/10 hover:text-current disabled:opacity-50"
              aria-label="Refresh backend connection status"
              title="Re-check /api/health"
            >
              <RefreshCw
                className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {user && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300">
              <User className="h-3.5 w-3.5 text-violet-400" />
              <span className="hidden max-w-[100px] truncate font-medium sm:inline">
                {user.username}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  navigate('/login', { replace: true })
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-300"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
