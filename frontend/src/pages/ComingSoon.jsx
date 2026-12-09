import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Bot,
  Clock,
  Mic,
  Settings,
  Sparkles,
  Target,
} from 'lucide-react'

const FEATURE_DETAILS = {
  'skill-assessment': {
    title: 'Skill Assessment',
    icon: Target,
    description:
      'Diagnostic quizzes and skill-gap evaluations tailored to your target career will live here once backend assessment endpoints are added.',
    plannedCapabilities: [
      'Role-specific baseline skill diagnostics',
      'Verified gap identification mapped to your roadmap',
      'Adaptive difficulty calibration over time',
    ],
  },
  'progress-tracker': {
    title: 'Progress Tracker',
    icon: BarChart3,
    description:
      'Interactive milestone check-offs, study session logging, and adaptive schedule adjustments are planned for an upcoming release.',
    plannedCapabilities: [
      'Track completed roadmap modules and daily hours',
      'Rebalance remaining days when your schedule changes',
      'Export historical study logs',
    ],
  },
  'learning-resources': {
    title: 'Learning Resources',
    icon: BookOpen,
    description:
      'A curated directory of courses, documentation, and hands-on projects aligned with your generated roadmap is not yet connected.',
    plannedCapabilities: [
      'Topic-indexed courses, docs, and project prompts',
      'Filtering by skill level and time budget',
      'Direct links mapped to roadmap milestones',
    ],
  },
  'ai-mentor': {
    title: 'AI Mentor',
    icon: Bot,
    description:
      'Conversational Q&A and continuous plan refinement powered by the CareerPilot backend are under development.',
    plannedCapabilities: [
      'Ask follow-up questions about your generated plan',
      'Request deeper explanations or alternative study paths',
      'Adjust milestones based on real feedback',
    ],
  },
  'mock-interviews': {
    title: 'Mock Interviews',
    icon: Mic,
    description:
      'Structured technical and behavioral interview simulations for your target role will be enabled in a future milestone.',
    plannedCapabilities: [
      'Role-targeted technical and behavioral question sets',
      'Timed practice sessions with structured rubric feedback',
      'Follow-up study recommendations for weak areas',
    ],
  },
  settings: {
    title: 'Settings',
    icon: Settings,
    description:
      'Workspace preferences, notification schedules, and profile management controls will be added in an upcoming version.',
    plannedCapabilities: [
      'Default study preferences and export formats',
      'Theme and accessibility customization',
      'Account and workspace configuration',
    ],
  },
}

export default function ComingSoon({ featureKey }) {
  const details = FEATURE_DETAILS[featureKey] || {
    title: 'Upcoming Feature',
    icon: Clock,
    description:
      'This module is currently on the CareerPilot roadmap and is not yet available.',
    plannedCapabilities: [],
  }

  const Icon = details.icon

  return (
    <div className="mx-auto max-w-3xl py-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-6 shadow-xl shadow-black/30 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            <Clock className="h-3.5 w-3.5" />
            Upcoming Feature — Not Yet Available
          </span>
        </div>

        <div className="mt-6 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/20 to-blue-600/20 text-violet-300 ring-1 ring-violet-500/30">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {details.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {details.description}
            </p>
          </div>
        </div>

        {details.plannedCapabilities.length > 0 && (
          <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Planned Capabilities
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              {details.plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition-all hover:from-violet-500 hover:to-blue-500"
          >
            <Sparkles className="h-4 w-4" />
            Go to Dashboard
          </Link>
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            View Career Roadmap
          </Link>
        </div>
      </div>
    </div>
  )
}
