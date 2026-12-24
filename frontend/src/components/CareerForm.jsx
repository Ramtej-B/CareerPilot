import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { parseSkillsInput } from '../services/api'
import { Button, Card, NotificationBanner, ProgressBar } from './ui'

const EXAMPLE_GOALS = [
  'Data Scientist',
  'Full-Stack Software Engineer',
  'UX / Product Designer',
  'Cybersecurity Analyst',
  'Commercial Pilot in India',
  'Learn photography with my smartphone',
]

const GENERATION_STEPS = [
  'Understanding your career goal.',
  'Identifying the skills you need.',
  'Finding suitable learning resources.',
  'Preparing your personalized roadmap.',
  'Organizing your study schedule.',
]

const STEP_LABELS = [
  'Career Goal',
  'About You',
  'Preferences',
  'Review',
  'Create Plan',
]

function addDaysToIso(days) {
  const dt = new Date()
  dt.setDate(dt.getDate() + days)
  return dt.toISOString().slice(0, 10)
}

const inputCls =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100 dark:placeholder:text-slate-500'

const labelCls = 'mb-1.5 block text-xs font-medium text-gray-700 dark:text-slate-300'

export default function CareerForm({ onSuccess }) {
  const {
    formValues,
    setFormValues,
    isGenerating,
    generationError,
    backendStatus,
    submitCareerPlan,
    setGenerationError,
  } = useCareer()

  const [step, setStep] = useState(0)
  const [stepError, setStepError] = useState('')
  const [genStage, setGenStage] = useState(0)

  useEffect(() => {
    if (!isGenerating) return
    const timer = setInterval(() => {
      setGenStage((prev) => Math.min(prev + 1, GENERATION_STEPS.length - 1))
    }, 3200)
    return () => clearInterval(timer)
  }, [isGenerating])

  const parsedSkills = parseSkillsInput(formValues.skillsInput)

  const updateField = (field, value) => {
    const next = { ...formValues, [field]: value }
    if (field === 'duration') {
      const days = Number(value)
      if (Number.isInteger(days) && days >= 1 && days <= 1825) {
        next.targetCompletionDate = addDaysToIso(days)
      }
    } else if (field === 'targetCompletionDate' && value) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const target = new Date(`${value}T00:00:00`)
      const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24))
      if (diffDays >= 1 && diffDays <= 1825) {
        next.duration = String(diffDays)
      }
    }
    setFormValues(next)
    setStepError('')
    setGenerationError('')
  }

  const validateCurrentStep = () => {
    if (step === 0) {
      const goal = formValues.careerGoal.trim()
      if (!goal || goal.length < 2) {
        setStepError('Please enter a career goal or skill you want to learn.')
        return false
      }
      if (goal.length > 300) {
        setStepError('Please keep your career goal under 300 characters.')
        return false
      }
    }
    if (step === 1) {
      if (parsedSkills.length > 40) {
        setStepError('Please enter 40 skills or fewer.')
        return false
      }
    }
    if (step === 2) {
      const hours = Number(formValues.studyHours)
      const days = Number(formValues.duration)
      if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
        setStepError('Please enter daily learning hours between 0.5 and 24.')
        return false
      }
      if (!Number.isInteger(days) || days < 1 || days > 1825) {
        setStepError('Please enter a whole number of days between 1 and 1825.')
        return false
      }
    }
    setStepError('')
    return true
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return
    setStep((s) => Math.min(s + 1, 3))
  }

  const handleGenerate = async () => {
    setGenStage(0)
    setStep(4)
    setStepError('')
    const result = await submitCareerPlan(formValues)
    if (result && typeof onSuccess === 'function') {
      onSuccess(result)
    } else if (!result) {
      setStep(3)
    }
  }

  const activeStep = isGenerating ? 4 : step

  return (
    <Card padding="p-6 sm:p-7">
      {/* Stepper */}
      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            Step {activeStep + 1} of {STEP_LABELS.length}
          </span>
          <span className="font-medium text-gray-500 dark:text-slate-400">
            {STEP_LABELS[activeStep]}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-label="Setup progress">
          {STEP_LABELS.map((label, idx) => (
            <div
              key={label}
              className={[
                'h-1.5 rounded-full transition-colors',
                idx < activeStep
                  ? 'bg-emerald-500'
                  : idx === activeStep
                    ? 'bg-indigo-600 dark:bg-indigo-500'
                    : 'bg-gray-200 dark:bg-slate-800',
              ].join(' ')}
              title={label}
            />
          ))}
        </div>
      </div>

      {backendStatus.state === 'offline' && (
        <NotificationBanner tone="warning" className="mb-5">
          CareerPilot is temporarily unavailable. Please try again shortly.
        </NotificationBanner>
      )}

      {(stepError || generationError) && (
        <NotificationBanner tone="error" className="mb-5">
          {stepError || generationError}
        </NotificationBanner>
      )}

      {/* Step 1: Career Goal */}
      {activeStep === 0 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              What do you want to become?
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              Write any career goal, profession, or skill in your own words.
            </p>
          </div>

          <div>
            <label htmlFor="wizard-goal" className={labelCls}>
              Your target career or skill
            </label>
            <textarea
              id="wizard-goal"
              rows={3}
              value={formValues.careerGoal}
              onChange={(e) => updateField('careerGoal', e.target.value)}
              placeholder="e.g., I want to become a data analyst from scratch or prepare to become a UX designer"
              className={`${inputCls} resize-none`}
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-gray-500 dark:text-slate-400">
              Popular examples
            </p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_GOALS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => updateField('careerGoal', ex)}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 2: About Yourself */}
      {activeStep === 1 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Tell us about yourself
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              This helps tailor your roadmap starting point so you skip what you already know.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wizard-edu" className={labelCls}>
                Current education level
              </label>
              <input
                id="wizard-edu"
                type="text"
                value={formValues.educationLevel}
                onChange={(e) => updateField('educationLevel', e.target.value)}
                placeholder="e.g., High school, Bachelor's, Graduate"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-bg" className={labelCls}>
                Field of study or background
              </label>
              <input
                id="wizard-bg"
                type="text"
                value={formValues.educationalBackground}
                onChange={(e) => updateField('educationalBackground', e.target.value)}
                placeholder="e.g., Computer Science, Commerce, Arts"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-exp" className={labelCls}>
                Previous experience
              </label>
              <input
                id="wizard-exp"
                type="text"
                value={formValues.workExperience}
                onChange={(e) => updateField('workExperience', e.target.value)}
                placeholder="e.g., Student, Beginner, 2 years in marketing"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-level" className={labelCls}>
                Current experience level
              </label>
              <select
                id="wizard-level"
                value={formValues.proficiencyLevel}
                onChange={(e) => updateField('proficiencyLevel', e.target.value)}
                className={inputCls}
              >
                <option value="beginner">Beginner — starting fresh</option>
                <option value="intermediate">Intermediate — know the basics</option>
                <option value="advanced">Advanced — building mastery</option>
                <option value="expert">Expert — specializing further</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="wizard-skills" className={labelCls}>
              Existing skills (optional, separated by commas)
            </label>
            <input
              id="wizard-skills"
              type="text"
              value={formValues.skillsInput}
              onChange={(e) => updateField('skillsInput', e.target.value)}
              placeholder="e.g., Python, Excel, Communication, Design"
              className={inputCls}
            />
            {parsedSkills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {parsedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Learning Preferences */}
      {activeStep === 2 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Set your learning preferences
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              We will pace your roadmap around your schedule, budget, and preferred style.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="wizard-hours" className={labelCls}>
                Daily study hours
              </label>
              <input
                id="wizard-hours"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={formValues.studyHours}
                onChange={(e) => updateField('studyHours', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-days" className={labelCls}>
                Preparation days
              </label>
              <input
                id="wizard-days"
                type="number"
                min="1"
                max="1825"
                step="1"
                value={formValues.duration}
                onChange={(e) => updateField('duration', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-date" className={labelCls}>
                Target deadline
              </label>
              <input
                id="wizard-date"
                type="date"
                value={formValues.targetCompletionDate}
                onChange={(e) => updateField('targetCompletionDate', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wizard-budget" className={labelCls}>
                Learning budget
              </label>
              <input
                id="wizard-budget"
                type="text"
                value={formValues.learningBudget}
                onChange={(e) => updateField('learningBudget', e.target.value)}
                placeholder="e.g., Free only, $50, Flexible"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-lang" className={labelCls}>
                Preferred language
              </label>
              <input
                id="wizard-lang"
                type="text"
                value={formValues.preferredLanguage}
                onChange={(e) => updateField('preferredLanguage', e.target.value)}
                placeholder="English"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="wizard-style" className={labelCls}>
                Preferred learning style
              </label>
              <select
                id="wizard-style"
                value={formValues.learningStyle}
                onChange={(e) => updateField('learningStyle', e.target.value)}
                className={inputCls}
              >
                <option value="Balanced">Balanced</option>
                <option value="Hands-on & Project-based">Hands-on & Project-based</option>
                <option value="Theory & Structured Reading">Reading & Theory</option>
                <option value="Visual & Guided Practice">Visual & Guided Practice</option>
              </select>
            </div>

            <div>
              <label htmlFor="wizard-country" className={labelCls}>
                Country / region (optional)
              </label>
              <input
                id="wizard-country"
                type="text"
                value={formValues.targetCountry}
                onChange={(e) => updateField('targetCountry', e.target.value)}
                placeholder="e.g., India, United States, Global"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wizard-objective" className={labelCls}>
                Main objective
              </label>
              <select
                id="wizard-objective"
                value={formValues.careerObjective}
                onChange={(e) => updateField('careerObjective', e.target.value)}
                className={inputCls}
              >
                <option value="employment">Get a job</option>
                <option value="freelancing">Freelancing</option>
                <option value="research">Research & academics</option>
                <option value="entrepreneurship">Start a business</option>
                <option value="personal_development">Personal growth</option>
              </select>
            </div>

            <div>
              <label htmlFor="wizard-equip" className={labelCls}>
                Available tools or devices (optional)
              </label>
              <input
                id="wizard-equip"
                type="text"
                value={formValues.availableResources}
                onChange={(e) => updateField('availableResources', e.target.value)}
                placeholder="e.g., Laptop, Smartphone only"
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Review */}
      {activeStep === 3 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              Review your profile
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              Double-check your details before we create your personalized roadmap.
            </p>
          </div>

          <div className="space-y-3">
            <div className="cp-surface-muted flex items-start justify-between gap-4 rounded-xl p-4">
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-slate-400">Career Goal</p>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {formValues.careerGoal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(0)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            </div>

            <div className="cp-surface-muted flex items-start justify-between gap-4 rounded-xl p-4">
              <div className="space-y-1 text-xs text-gray-700 dark:text-slate-300">
                <p className="font-medium text-gray-500 dark:text-slate-400">Background</p>
                <p>
                  <strong className="text-gray-900 dark:text-gray-100">Level:</strong>{' '}
                  <span className="capitalize">{formValues.proficiencyLevel}</span>
                  {formValues.educationLevel ? ` • ${formValues.educationLevel}` : ''}
                </p>
                {parsedSkills.length > 0 && (
                  <p>
                    <strong className="text-gray-900 dark:text-gray-100">Skills:</strong>{' '}
                    {parsedSkills.join(', ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            </div>

            <div className="cp-surface-muted flex items-start justify-between gap-4 rounded-xl p-4">
              <div className="space-y-1 text-xs text-gray-700 dark:text-slate-300">
                <p className="font-medium text-gray-500 dark:text-slate-400">Learning Preferences</p>
                <p>
                  <strong className="text-gray-900 dark:text-gray-100">Pace:</strong>{' '}
                  {formValues.studyHours} hrs/day for {formValues.duration} days
                  {formValues.targetCompletionDate ? ` (by ${formValues.targetCompletionDate})` : ''}
                </p>
                <p>
                  <strong className="text-gray-900 dark:text-gray-100">Style:</strong>{' '}
                  {formValues.learningStyle} • {formValues.preferredLanguage || 'English'}
                  {formValues.learningBudget ? ` • Budget: ${formValues.learningBudget}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 5: Friendly Generation Progress */}
      {activeStep === 4 && (
        <div className="py-6 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            Creating your personalized roadmap
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
            This usually takes a moment. Please stay on this page.
          </p>

          <div className="mx-auto mt-6 max-w-md">
            <ProgressBar
              value={Math.round(((genStage + 1) / GENERATION_STEPS.length) * 100)}
              tone="indigo"
            />
          </div>

          <ul className="mx-auto mt-6 max-w-sm space-y-2.5 text-left text-sm">
            {GENERATION_STEPS.map((msg, idx) => {
              const done = idx < genStage
              const active = idx === genStage
              return (
                <li
                  key={msg}
                  className={[
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 transition-colors',
                    done
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : active
                        ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'text-gray-400 dark:text-slate-500',
                  ].join(' ')}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-500" />
                  ) : (
                    <Check className="h-4 w-4 shrink-0 opacity-30" />
                  )}
                  <span>{msg}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Navigation Buttons */}
      {activeStep < 4 && (
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-gray-100 pt-5 dark:border-slate-800">
          {activeStep > 0 ? (
            <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {activeStep < 3 ? (
            <Button onClick={handleNext}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleGenerate} disabled={isGenerating}>
              <Sparkles className="h-4 w-4" />
              Create Personalized Roadmap
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}
