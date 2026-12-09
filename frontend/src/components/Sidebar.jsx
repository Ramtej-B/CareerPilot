import { NavLink } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  Compass,
  GitBranch,
  History,
  Layers,
  LayoutDashboard,
  Map,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Target,
  UserCheck,
  X,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    section: 'core',
  },
  {
    label: 'Career Search',
    to: '/career-search',
    icon: Search,
    section: 'core',
  },
  {
    label: 'Student Profile',
    to: '/profile',
    icon: UserCheck,
    section: 'core',
  },
  {
    label: 'Career Roadmap',
    to: '/roadmap',
    icon: Map,
    section: 'core',
  },
  {
    label: 'Skill Graph',
    to: '/skill-graph',
    icon: GitBranch,
    section: 'core',
  },
  {
    label: 'Skill Gap Analysis',
    to: '/skill-gap',
    icon: Layers,
    section: 'core',
  },
  {
    label: 'Study Planner',
    to: '/study-planner',
    icon: CalendarDays,
    section: 'adaptive',
  },
  {
    label: 'Skill Assessment',
    to: '/skill-assessment',
    icon: Target,
    section: 'adaptive',
  },
  {
    label: 'Progress Analytics',
    to: '/progress-tracker',
    icon: BarChart3,
    section: 'adaptive',
  },
  {
    label: 'Learning Resources',
    to: '/learning-resources',
    icon: BookOpen,
    section: 'adaptive',
  },
  {
    label: 'AI Mentor',
    to: '/ai-mentor',
    icon: Bot,
    section: 'adaptive',
  },
  {
    label: 'Mock Interviews',
    to: '/mock-interviews',
    icon: Mic,
    section: 'adaptive',
  },
  {
    label: 'Agent Activity',
    to: '/agent-activity',
    icon: Activity,
    section: 'system',
  },
  {
    label: 'Revision History',
    to: '/revision-history',
    icon: History,
    section: 'system',
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: Settings,
    section: 'system',
  },
]

function BrandLogo({ collapsed }) {
  return (
    <div className="flex items-center gap-3 overflow-hidden">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 shadow-lg shadow-violet-950/60 ring-1 ring-white/15">
        <Compass className="h-5 w-5 text-white" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-base font-semibold tracking-tight text-white">
              CareerPilot
            </span>
            <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-300 ring-1 ring-violet-500/30">
              AI
            </span>
          </div>
          <p className="truncate text-[11px] text-slate-400">
            Universal Career Agent
          </p>
        </div>
      )}
    </div>
  )
}

export default function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const { planResult } = useCareer()

  const readiness = planResult?.readiness_metrics?.preparation_readiness_score

  const renderNavLinks = (collapsed) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Navigation">
      {!collapsed && (
        <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Planning & Roadmap
        </p>
      )}
      {NAV_ITEMS.map((item, index) => {
        const Icon = item.icon
        const prevSection = index > 0 ? NAV_ITEMS[index - 1].section : null
        const showAdaptiveHeader = !collapsed && item.section === 'adaptive' && prevSection !== 'adaptive'
        const showSystemHeader = !collapsed && item.section === 'system' && prevSection !== 'system'

        return (
          <div key={item.to}>
            {showAdaptiveHeader && (
              <p className="mb-2 mt-5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Adaptive Copilot
              </p>
            )}
            {showSystemHeader && (
              <p className="mb-2 mt-5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                System
              </p>
            )}
            <NavLink
              to={item.to}
              end={item.to === '/'}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                [
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  collapsed ? 'justify-center px-2' : '',
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/20 via-indigo-600/15 to-blue-600/10 text-white ring-1 ring-violet-500/35 shadow-sm shadow-violet-950/30'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={[
                      'h-[18px] w-[18px] shrink-0 transition-colors',
                      isActive
                        ? 'text-violet-400'
                        : 'text-slate-400 group-hover:text-blue-400',
                    ].join(' ')}
                  />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                  {!collapsed && item.to === '/roadmap' && planResult && (
                    <span
                      className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30"
                      title="Active roadmap version"
                    >
                      v{planResult.version || 1}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </div>
        )
      })}
    </nav>
  )

  return (
    <>
      <aside
        className={[
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl transition-all duration-200',
          isCollapsed ? 'lg:w-[76px]' : 'lg:w-64',
        ].join(' ')}
      >
        <div
          className={[
            'flex h-16 items-center border-b border-slate-800/80 px-4',
            isCollapsed ? 'justify-center' : 'justify-between',
          ].join(' ')}
        >
          <BrandLogo collapsed={isCollapsed} />
          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center border-b border-slate-800/60 py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNavLinks(isCollapsed)}

        {!isCollapsed && (
          <div className="border-t border-slate-800/80 p-3">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-200">
                  Active Roadmap
                </p>
                {typeof readiness === 'number' && (
                  <span className="text-[11px] font-semibold text-violet-300">
                    {readiness}%
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {planResult ? planResult.career_goal : 'No roadmap generated yet'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-[#0b1120] shadow-2xl transition-transform duration-200 lg:hidden',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        aria-label="Mobile Navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <BrandLogo collapsed={false} />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {renderNavLinks(false)}
      </aside>
    </>
  )
}
