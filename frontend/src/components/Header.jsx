import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, MessageSquare } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCareer } from '../context/CareerContext'
import { ThemeToggle } from './ui'

const ROUTE_META = {
  '/': { title: 'Home', subtitle: 'Your career preparation overview' },
  '/careers': { title: 'My Careers', subtitle: 'Explore goals and manage saved plans' },
  '/career-search': { title: 'My Careers', subtitle: 'Explore goals and manage saved plans' },
  '/profile': { title: 'My Profile', subtitle: 'Your education, skills, and learning goals' },
  '/roadmap': { title: 'My Roadmap', subtitle: 'Your step-by-step personalized learning path' },
  '/skill-graph': { title: 'Skill Roadmap', subtitle: 'See how skills connect and unlock' },
  '/skill-gap': { title: 'Skills to Build', subtitle: 'Focus areas tailored to your goal' },
  '/study-planner': { title: 'Study Planner', subtitle: 'Organize your daily and weekly study schedule' },
  '/skill-assessment': { title: 'Skill Assessment', subtitle: 'Check your understanding with quizzes and exercises' },
  '/progress-tracker': { title: 'My Progress', subtitle: 'Track completed lessons, skills, and milestones' },
  '/learning-resources': { title: 'Learning Resources', subtitle: 'Helpful guides and materials for your goal' },
  '/ai-mentor': { title: 'AI Mentor', subtitle: 'Ask questions and get guidance on your path' },
  '/revision-history': { title: 'Plan Update History', subtitle: 'See how your roadmap has evolved over time' },
  '/mock-interviews': { title: 'Mock Interviews', subtitle: 'Practice realistic scenarios with clear feedback' },
  '/settings': { title: 'Settings', subtitle: 'Manage your profile, theme, and learning preferences' },
}

export default function Header({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { planResult } = useCareer()

  const meta = ROUTE_META[pathname] || {
    title: 'CareerPilot',
    subtitle: 'Your personalized career preparation platform',
  }

  const initial = user?.username ? user.username.charAt(0).toUpperCase() : 'U'

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-[var(--bg-header)] backdrop-blur-md dark:border-slate-800/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-gray-900 sm:text-lg dark:text-gray-100">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-gray-500 sm:block dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {planResult && pathname !== '/ai-mentor' && (
            <Link
              to="/ai-mentor"
              className="hidden items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 sm:inline-flex dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Ask Mentor
            </Link>
          )}

          <ThemeToggle />

          {user && (
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 dark:border-slate-700/80 dark:bg-slate-900">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white dark:bg-indigo-500">
                {initial}
              </div>
              <span className="hidden max-w-[110px] truncate text-xs font-medium text-gray-700 sm:inline dark:text-slate-200">
                {user.username}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await logout()
                  navigate('/login', { replace: true })
                }}
                className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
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
