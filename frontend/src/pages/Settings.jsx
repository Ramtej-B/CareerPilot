import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check,
  Compass,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sliders,
  Sun,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCareer } from '../context/CareerContext'
import { useTheme } from '../context/ThemeContext'
import { Button, Card, NotificationBanner } from '../components/ui'

const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright and clean for daytime study',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Easy on the eyes in low light',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'System default',
    description: 'Matches your device preference',
    icon: Monitor,
  },
]

const inputCls =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100 dark:placeholder:text-slate-500'

const labelCls = 'mb-1.5 block text-xs font-medium text-gray-700 dark:text-slate-300'

export default function Settings() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const {
    planResult,
    formValues,
    setFormValues,
    isMutating,
    lastAdaptationNotice,
    handleAdaptRoadmap,
  } = useCareer()

  const [hours, setHours] = useState(
    String(planResult?.user_profile?.study_hours ?? planResult?.study_hours ?? formValues.studyHours ?? 2)
  )
  const [duration, setDuration] = useState(
    String(planResult?.user_profile?.duration ?? planResult?.duration ?? formValues.duration ?? 30)
  )
  const [language, setLanguage] = useState(formValues.preferredLanguage || 'English')
  const [budget, setBudget] = useState(formValues.learningBudget || '')
  const [learningStyle, setLearningStyle] = useState(formValues.learningStyle || 'Balanced')
  const [savedNotice, setSavedNotice] = useState('')

  const handleSavePreferences = async (e) => {
    e.preventDefault()
    setSavedNotice('')

    setFormValues((prev) => ({
      ...prev,
      studyHours: hours,
      duration,
      preferredLanguage: language,
      learningBudget: budget,
      learningStyle,
    }))

    if (planResult?.roadmap_id) {
      await handleAdaptRoadmap({
        event_type: 'schedule_change',
        study_hours: Number(hours),
        duration: Number(duration),
      })
      setSavedNotice('Your learning preferences and roadmap schedule have been updated.')
    } else {
      setSavedNotice('Your learning preferences have been saved for your next roadmap.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          Settings
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
          Manage your profile, appearance, and learning preferences.
        </p>
      </div>

      {(savedNotice || lastAdaptationNotice) && (
        <NotificationBanner tone="success" onDismiss={() => setSavedNotice('')}>
          {savedNotice || lastAdaptationNotice}
        </NotificationBanner>
      )}

      {/* Profile */}
      <Card>
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <User className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Profile</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Your account and current career preparation details
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="cp-surface-muted rounded-xl p-3.5">
            <dt className="text-xs font-medium text-gray-500 dark:text-slate-400">Display name</dt>
            <dd className="mt-1 font-semibold text-gray-900 dark:text-gray-100">
              {user?.username || '—'}
            </dd>
          </div>
          <div className="cp-surface-muted rounded-xl p-3.5">
            <dt className="text-xs font-medium text-gray-500 dark:text-slate-400">Current career goal</dt>
            <dd className="mt-1 truncate font-semibold text-gray-900 dark:text-gray-100">
              {planResult?.career_goal || formValues.careerGoal || 'Not chosen yet'}
            </dd>
          </div>
          <div className="cp-surface-muted rounded-xl p-3.5 sm:col-span-2">
            <dt className="text-xs font-medium text-gray-500 dark:text-slate-400">Education background</dt>
            <dd className="mt-1 text-gray-800 dark:text-slate-200">
              {planResult?.user_profile?.education_background ||
                formValues.educationalBackground ||
                formValues.educationLevel ||
                'Add your background when creating or updating a roadmap'}
            </dd>
          </div>
        </dl>
      </Card>

      {/* Appearance */}
      <Card>
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Palette className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Appearance
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Choose how CareerPilot looks on this device
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon
            const selected = theme === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                aria-pressed={selected}
                className={[
                  'relative flex flex-col items-start rounded-xl border p-4 text-left transition-colors',
                  selected
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : 'border-gray-200 bg-white hover:border-gray-300 dark:border-slate-700/80 dark:bg-slate-900/50 dark:hover:border-slate-600',
                ].join(' ')}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon
                    className={[
                      'h-5 w-5',
                      selected
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-gray-500 dark:text-slate-400',
                    ].join(' ')}
                  />
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white dark:bg-indigo-500">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {opt.label}
                </p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                  {opt.description}
                </p>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Learning Preferences */}
      <Card>
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Learning Preferences
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Adjust your study pace and preferred learning style
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pref-hours" className={labelCls}>
                Daily learning hours
              </label>
              <input
                id="pref-hours"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pref-days" className={labelCls}>
                Preparation deadline (days)
              </label>
              <input
                id="pref-days"
                type="number"
                min="1"
                max="1825"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pref-lang" className={labelCls}>
                Preferred learning language
              </label>
              <input
                id="pref-lang"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="English"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pref-budget" className={labelCls}>
                Learning budget
              </label>
              <input
                id="pref-budget"
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., Free only, $50, Flexible"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pref-style" className={labelCls}>
                Preferred learning style
              </label>
              <select
                id="pref-style"
                value={learningStyle}
                onChange={(e) => setLearningStyle(e.target.value)}
                className={inputCls}
              >
                <option value="Balanced">Balanced</option>
                <option value="Hands-on & Project-based">Hands-on & Project-based</option>
                <option value="Theory & Structured Reading">Reading & Theory</option>
                <option value="Visual & Guided Practice">Visual & Guided Practice</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isMutating}>
              {planResult ? 'Save & Update Roadmap Schedule' : 'Save Preferences'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Privacy & Security */}
      <Card>
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Account & Session
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Manage your active sign-in on this browser
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Sign out of your CareerPilot account on this device. Your saved roadmaps remain safe.
          </p>
          <Button
            variant="secondary"
            onClick={async () => {
              await logout()
              navigate('/login', { replace: true })
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </Card>

      {/* About CareerPilot */}
      <Card>
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Compass className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              About CareerPilot
            </h3>
            <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-400">
              CareerPilot helps students and lifelong learners turn any career ambition into a clear, personalized study roadmap with guided practice, progress tracking, and mentor support.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
