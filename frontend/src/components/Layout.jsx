import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { CalendarDays, Home, Map, MessageSquare } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import Header from './Header'
import Sidebar from './Sidebar'
import { NotificationBanner } from './ui'

const MOBILE_TABS = [
  { label: 'Home', to: '/', icon: Home, end: true },
  { label: 'Roadmap', to: '/roadmap', icon: Map },
  { label: 'Planner', to: '/study-planner', icon: CalendarDays },
  { label: 'Mentor', to: '/ai-mentor', icon: MessageSquare },
]

export default function Layout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { backendStatus } = useCareer()

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        <main className="flex-1 pb-20 lg:pb-8">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {backendStatus.state === 'offline' && (
              <NotificationBanner tone="warning" className="mb-5">
                CareerPilot is temporarily unavailable. Please try again shortly.
              </NotificationBanner>
            )}
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-gray-200 bg-[var(--bg-header)] px-2 py-1.5 backdrop-blur-md lg:hidden dark:border-slate-800"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                [
                  'flex min-w-[64px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
