import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Compass,
  Home,
  Map,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Target,
  X,
} from 'lucide-react'
import { BrandLogo } from './ui'
import { useCareer } from '../context/CareerContext'

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { label: 'Home', to: '/', icon: Home, end: true },
      { label: 'My Careers', to: '/careers', icon: Compass },
    ],
  },
  {
    label: 'Preparation',
    items: [
      { label: 'My Roadmap', to: '/roadmap', icon: Map },
      { label: 'Study Planner', to: '/study-planner', icon: CalendarDays },
      { label: 'Skill Assessment', to: '/skill-assessment', icon: Target },
      { label: 'Learning Resources', to: '/learning-resources', icon: BookOpen },
      { label: 'My Progress', to: '/progress-tracker', icon: BarChart3 },
    ],
  },
  {
    label: 'Career Development',
    items: [
      { label: 'AI Mentor', to: '/ai-mentor', icon: MessageSquare },
      { label: 'Mock Interviews', to: '/mock-interviews', icon: Mic },
    ],
  },
  {
    label: 'Account',
    items: [{ label: 'Settings', to: '/settings', icon: Settings }],
  },
]

export default function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const { planResult } = useCareer()
  const readiness = planResult?.readiness_metrics?.preparation_readiness_score

  const renderNav = (collapsed) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label} className="space-y-1">
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
              {section.label}
            </p>
          )}
          {section.items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  [
                    'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    collapsed ? 'justify-center px-2' : '',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-gray-100',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={[
                        'h-[18px] w-[18px] shrink-0 transition-colors',
                        isActive
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-gray-400 group-hover:text-gray-700 dark:text-slate-500 dark:group-hover:text-slate-300',
                      ].join(' ')}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={[
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-gray-200 bg-[var(--bg-sidebar)] transition-all duration-200 dark:border-slate-800/80',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64',
        ].join(' ')}
      >
        <div
          className={[
            'flex h-16 items-center border-b border-gray-200 px-4 dark:border-slate-800/80',
            isCollapsed ? 'justify-center' : 'justify-between',
          ].join(' ')}
        >
          <BrandLogo collapsed={isCollapsed} showTagline />
          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center border-b border-gray-200 py-2 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNav(isCollapsed)}

        {!isCollapsed && (
          <div className="border-t border-gray-200 p-3 dark:border-slate-800/80">
            <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-900/70">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Active Goal
                </p>
                {typeof readiness === 'number' && (
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {readiness}%
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-xs font-medium text-gray-900 dark:text-gray-100">
                {planResult ? planResult.career_goal : 'No career plan yet'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-xs lg:hidden dark:bg-black/70"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-gray-200 bg-[var(--bg-sidebar)] shadow-2xl transition-transform duration-200 lg:hidden dark:border-slate-800',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        aria-label="Mobile navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4 dark:border-slate-800">
          <BrandLogo collapsed={false} showTagline />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {renderNav(false)}
      </aside>
    </>
  )
}
