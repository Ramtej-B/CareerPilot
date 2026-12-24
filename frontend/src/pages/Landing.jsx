import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Map,
  MessageSquare,
  Target,
} from 'lucide-react'
import { Badge, BrandLogo, Card, ThemeToggle } from '../components/ui'

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Share your career goal',
    description:
      'Describe the role or skill you want to build in plain language, along with your background and daily study time.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Follow your personalized path',
    description:
      'Receive a structured roadmap broken into phases, key skills, practical exercises, and a realistic weekly schedule.',
    icon: Map,
  },
  {
    step: '03',
    title: 'Practice, check in, and adapt',
    description:
      'Take quick assessments, ask your AI Mentor for help, and let your plan adjust smoothly as your skills or schedule change.',
    icon: Target,
  },
]

const BENEFITS = [
  {
    title: 'Built for any career path',
    description:
      'Explore technical, creative, scientific, healthcare, business, or hands-on professions in one place.',
    icon: Compass,
  },
  {
    title: 'Clear daily study plans',
    description:
      'Turn big goals into manageable daily sessions that respect your available hours and target timeline.',
    icon: CalendarDays,
  },
  {
    title: 'Guided skill checks',
    description:
      'Confirm what you have learned with focused quizzes and scenario-based practice with actionable feedback.',
    icon: BookOpen,
  },
  {
    title: 'Always-available mentor',
    description:
      'Ask follow-up questions about your current phase, tricky topics, or schedule changes whenever you get stuck.',
    icon: MessageSquare,
  },
]

const EXAMPLE_CAREERS = [
  'Data Scientist',
  'Software Engineer',
  'Product Designer',
  'Cybersecurity Analyst',
  'Commercial Pilot',
  'Physician',
  'Financial Analyst',
  'Robotics Engineer',
  'Smartphone Photographer',
  'Quantum Computing Engineer',
  'Biomedical Researcher',
  'UX Researcher',
]

const PREVIEW_PHASES = [
  {
    phase: 'Phase 1',
    title: 'Core Foundations',
    status: 'Completed',
    tone: 'green',
    detail: 'Key concepts and prerequisites',
    icon: CheckCircle2,
  },
  {
    phase: 'Phase 2',
    title: 'Applied Practice',
    status: 'In Progress',
    tone: 'indigo',
    detail: 'Hands-on exercises and mini projects',
    icon: Clock,
  },
  {
    phase: 'Phase 3',
    title: 'Readiness & Review',
    status: 'Recommended Next',
    tone: 'neutral',
    detail: 'Skill checks and interview scenarios',
    icon: Circle,
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-[var(--bg-header)] backdrop-blur-md dark:border-slate-800/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo size="md" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              to="/login"
              className="rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge tone="indigo">Adaptive Career Preparation</Badge>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl dark:text-gray-50">
                Your ambition. Your personalized path.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg dark:text-slate-400">
                CareerPilot turns any career goal into a clear, step-by-step learning plan tailored to your background, available hours, and pace — and adapts with you along the way.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign In
                </Link>
              </div>
            </div>

            {/* Roadmap Preview Mockup */}
            <div className="lg:col-span-6">
              <Card padding="p-6" className="shadow-lg">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      Sample Roadmap Preview
                    </p>
                    <h2 className="mt-0.5 text-lg font-semibold text-gray-900 dark:text-gray-100">
                      From Beginner to Job-Ready
                    </h2>
                  </div>
                  <Badge tone="neutral">3 Phases</Badge>
                </div>

                <div className="mt-5 space-y-3">
                  {PREVIEW_PHASES.map((item) => {
                    const Icon = item.icon
                    return (
                      <div
                        key={item.phase}
                        className="flex items-start gap-3.5 rounded-xl border border-gray-100 bg-gray-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <Icon
                          className={[
                            'mt-0.5 h-5 w-5 shrink-0',
                            item.tone === 'green'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.tone === 'indigo'
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-gray-400 dark:text-slate-500',
                          ].join(' ')}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {item.phase}: {item.title}
                            </p>
                            <Badge tone={item.tone}>{item.status}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-xs text-indigo-800 dark:bg-indigo-500/12 dark:text-indigo-200">
                  <span className="font-medium">Example preview — your actual roadmap is built from your own goal.</span>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="border-y border-gray-200 bg-white/60 py-16 dark:border-slate-800/80 dark:bg-slate-900/30">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
                A clear path in three simple steps
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon
                return (
                  <Card key={item.step} padding="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-bold text-gray-300 dark:text-slate-700">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-gray-100">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* Key Benefits */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Why CareerPilot
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
              Designed to keep students moving forward
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {BENEFITS.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.title} padding="p-6" className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Supported Career Examples */}
        <section className="border-t border-gray-200 py-16 dark:border-slate-800/80">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Supported Career Examples
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
                Explore any profession or skill
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-gray-600 dark:text-slate-400">
                Start from scratch or build on what you already know. These are just a few examples of paths students prepare for.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-2.5">
              {EXAMPLE_CAREERS.map((career) => (
                <span
                  key={career}
                  className="cp-surface rounded-full px-4 py-2 text-xs font-medium text-gray-700 sm:text-sm dark:text-slate-200"
                >
                  {career}
                </span>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Create Your Free Roadmap
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 py-8 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-gray-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <BrandLogo size="sm" />
          <p>Personalized career preparation designed for learners.</p>
        </div>
      </footer>
    </div>
  )
}
