import { useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  GraduationCap,
  Layers,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { parseSkillsInput } from '../services/api'

const NATURAL_LANGUAGE_EXAMPLES = [
  'I want to become a quantum computing engineer.',
  'I know Python and SQL and want to become a data scientist.',
  'I want to become a commercial pilot in India.',
  'I want to learn photography using only my smartphone.',
  'I want to learn cybersecurity from scratch.',
  'I want to become a doctor after completing school.',
]

function validateForm(values) {
  const errors = {}
  const goal = values.careerGoal.trim()

  if (!goal) {
    errors.careerGoal = 'Enter a profession, career goal, or skill to learn.'
  } else if (goal.length < 2) {
    errors.careerGoal = 'Target career or skill must be at least 2 characters.'
  } else if (goal.length > 300) {
    errors.careerGoal = 'Target career must be 300 characters or fewer.'
  }

  const parsedSkills = parseSkillsInput(values.skillsInput)
  if (parsedSkills.length > 40) {
    errors.skillsInput = 'Please enter 40 skills or fewer.'
  } else if (parsedSkills.some((skill) => skill.length > 80)) {
    errors.skillsInput = 'Each skill must be 80 characters or fewer.'
  }

  const hoursNum = Number(values.studyHours)
  if (values.studyHours === '' || values.studyHours === null) {
    errors.studyHours = 'Daily study hours is required.'
  } else if (!Number.isFinite(hoursNum) || hoursNum <= 0) {
    errors.studyHours = 'Daily study hours must be greater than 0.'
  } else if (hoursNum > 24) {
    errors.studyHours = 'Daily study hours cannot exceed 24.'
  }

  const durationNum = Number(values.duration)
  if (values.duration === '' || values.duration === null) {
    errors.duration = 'Preparation duration is required.'
  } else if (!Number.isFinite(durationNum) || !Number.isInteger(durationNum)) {
    errors.duration = 'Duration must be a whole number of days.'
  } else if (durationNum < 1) {
    errors.duration = 'Duration must be at least 1 day.'
  } else if (durationNum > 1825) {
    errors.duration = 'Duration cannot exceed 1825 days (5 years).'
  }

  return errors
}

function addDaysToIso(days) {
  const dt = new Date()
  dt.setDate(dt.getDate() + days)
  return dt.toISOString().slice(0, 10)
}

export default function CareerForm({ onSuccess }) {
  const {
    formValues,
    setFormValues,
    isGenerating,
    backendStatus,
    submitCareerPlan,
    setGenerationError,
  } = useCareer()

  const [fieldErrors, setFieldErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showFullProfile, setShowFullProfile] = useState(true)

  const parsedSkills = parseSkillsInput(formValues.skillsInput)

  const handleFieldChange = (field, value) => {
    let nextValues = { ...formValues, [field]: value }

    if (field === 'duration') {
      const days = Number(value)
      if (Number.isInteger(days) && days >= 1 && days <= 1825) {
        nextValues.targetCompletionDate = addDaysToIso(days)
      }
    } else if (field === 'targetCompletionDate' && value) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const target = new Date(`${value}T00:00:00`)
      const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24))
      if (diffDays >= 1 && diffDays <= 1825) {
        nextValues.duration = String(diffDays)
      }
    }

    setFormValues(nextValues)
    setGenerationError('')

    if (touched[field]) {
      const nextErrors = validateForm(nextValues)
      setFieldErrors((prev) => ({
        ...prev,
        [field]: nextErrors[field],
      }))
    }
  }

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const nextErrors = validateForm(formValues)
    setFieldErrors((prev) => ({
      ...prev,
      [field]: nextErrors[field],
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const errors = validateForm(formValues)
    setFieldErrors(errors)
    setTouched({
      careerGoal: true,
      skillsInput: true,
      studyHours: true,
      duration: true,
    })

    if (Object.keys(errors).length > 0) return

    const result = await submitCareerPlan(formValues)
    if (result && typeof onSuccess === 'function') {
      onSuccess(result)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 shadow-xl shadow-black/30 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300 ring-1 ring-violet-500/25">
            <Sparkles className="h-3.5 w-3.5" />
            Universal Career Onboarding
          </span>
          <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-white">
            Design Your Career Pathway
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Enter any profession, skill, or natural language goal. LangGraph agents analyze requirements, skill gaps, and RAG citations.
          </p>
        </div>
      </div>

      {backendStatus.state === 'offline' && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium text-amber-100">Backend appears offline</p>
            <p className="mt-0.5 text-amber-200/80">
              Ensure Flask is running at <code className="text-amber-100">{backendStatus.apiUrl}</code> before generating.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Target Profession / Natural Language Goal */}
        <div>
          <label
            htmlFor="careerGoal"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
          >
            <Target className="h-3.5 w-3.5 text-violet-400" />
            Target Profession, Skill, or Natural Language Goal *
          </label>
          <textarea
            id="careerGoal"
            name="careerGoal"
            rows={2}
            value={formValues.careerGoal}
            onChange={(e) => handleFieldChange('careerGoal', e.target.value)}
            onBlur={() => handleFieldBlur('careerGoal')}
            disabled={isGenerating}
            placeholder="e.g., I want to become a commercial pilot in India or learn quantum computing from scratch"
            aria-invalid={Boolean(fieldErrors.careerGoal)}
            className={[
              'w-full resize-none rounded-xl border bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-colors disabled:opacity-60',
              fieldErrors.careerGoal
                ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-800 focus:border-violet-500 focus:ring-violet-500/20',
            ].join(' ')}
          />
          {fieldErrors.careerGoal && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.careerGoal}</p>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            {NATURAL_LANGUAGE_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                disabled={isGenerating}
                onClick={() => handleFieldChange('careerGoal', example)}
                className="rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1 text-left text-[11px] text-slate-400 transition-colors hover:border-violet-500/40 hover:text-violet-200 disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Existing Skills & Current Proficiency */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="skillsInput"
              className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-200"
            >
              <span className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-blue-400" />
                Existing Skills
              </span>
              <span className="text-[11px] font-normal text-slate-500">
                Optional, comma-separated
              </span>
            </label>
            <input
              id="skillsInput"
              name="skillsInput"
              type="text"
              value={formValues.skillsInput}
              onChange={(e) => handleFieldChange('skillsInput', e.target.value)}
              onBlur={() => handleFieldBlur('skillsInput')}
              disabled={isGenerating}
              placeholder="e.g., Python, SQL, Communication"
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
            />
            {fieldErrors.skillsInput && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.skillsInput}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="proficiencyLevel"
              className="mb-1.5 block text-xs font-medium text-slate-200"
            >
              Proficiency Level
            </label>
            <select
              id="proficiencyLevel"
              value={formValues.proficiencyLevel}
              onChange={(e) => handleFieldChange('proficiencyLevel', e.target.value)}
              disabled={isGenerating}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </select>
          </div>
        </div>

        {parsedSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {parsedSkills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-200"
              >
                {skill}
              </span>
            ))}
          </div>
        )}

        {/* Daily Study Hours, Duration & Target Date */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="studyHours"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
            >
              <Clock className="h-3.5 w-3.5 text-violet-400" />
              Daily Hours *
            </label>
            <input
              id="studyHours"
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={formValues.studyHours}
              onChange={(e) => handleFieldChange('studyHours', e.target.value)}
              onBlur={() => handleFieldBlur('studyHours')}
              disabled={isGenerating}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            {fieldErrors.studyHours && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.studyHours}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="duration"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
            >
              <CalendarDays className="h-3.5 w-3.5 text-blue-400" />
              Days *
            </label>
            <input
              id="duration"
              type="number"
              min="1"
              max="1825"
              step="1"
              value={formValues.duration}
              onChange={(e) => handleFieldChange('duration', e.target.value)}
              onBlur={() => handleFieldBlur('duration')}
              disabled={isGenerating}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {fieldErrors.duration && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.duration}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="targetCompletionDate"
              className="mb-1.5 block text-xs font-medium text-slate-200"
            >
              Target Date
            </label>
            <input
              id="targetCompletionDate"
              type="date"
              value={formValues.targetCompletionDate}
              onChange={(e) =>
                handleFieldChange('targetCompletionDate', e.target.value)
              }
              disabled={isGenerating}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Toggle Full Universal Profile */}
        <button
          type="button"
          onClick={() => setShowFullProfile((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" />
            Profile, Country, Budget, Equipment & Objective (16-field intake)
          </span>
          {showFullProfile ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showFullProfile && (
          <div className="space-y-3 rounded-xl border border-slate-800/80 bg-slate-950/40 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <GraduationCap className="h-3.5 w-3.5 text-violet-400" />
                  Education Level
                </label>
                <input
                  type="text"
                  value={formValues.educationLevel}
                  onChange={(e) => handleFieldChange('educationLevel', e.target.value)}
                  placeholder="e.g., High School, B.Tech, Graduate"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Educational Background
                </label>
                <input
                  type="text"
                  value={formValues.educationalBackground}
                  onChange={(e) =>
                    handleFieldChange('educationalBackground', e.target.value)
                  }
                  placeholder="e.g., Physics & Math, Computer Science, Commerce"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Globe className="h-3.5 w-3.5 text-blue-400" />
                  Target Country
                </label>
                <input
                  type="text"
                  value={formValues.targetCountry}
                  onChange={(e) => handleFieldChange('targetCountry', e.target.value)}
                  placeholder="e.g., India, United States, Global"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Preferred Industry
                </label>
                <input
                  type="text"
                  value={formValues.preferredIndustry}
                  onChange={(e) =>
                    handleFieldChange('preferredIndustry', e.target.value)
                  }
                  placeholder="e.g., Healthcare, Aviation, FinTech, Media"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Desired Specialization
                </label>
                <input
                  type="text"
                  value={formValues.desiredSpecialization}
                  onChange={(e) =>
                    handleFieldChange('desiredSpecialization', e.target.value)
                  }
                  placeholder="e.g., Reinforcement Learning, Street Photography"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Previous Work Experience
                </label>
                <input
                  type="text"
                  value={formValues.workExperience}
                  onChange={(e) => handleFieldChange('workExperience', e.target.value)}
                  placeholder="e.g., Student, 2 yrs backend dev, Career switcher"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Career Objective
                </label>
                <select
                  value={formValues.careerObjective}
                  onChange={(e) => handleFieldChange('careerObjective', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                >
                  <option value="employment">Employment</option>
                  <option value="freelancing">Freelancing</option>
                  <option value="research">Research</option>
                  <option value="entrepreneurship">Entrepreneurship</option>
                  <option value="personal_development">Personal Development</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Learning Budget
                </label>
                <input
                  type="text"
                  value={formValues.learningBudget}
                  onChange={(e) => handleFieldChange('learningBudget', e.target.value)}
                  placeholder="e.g., Free only, $100 total, University tuition"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Preferred Language
                </label>
                <input
                  type="text"
                  value={formValues.preferredLanguage}
                  onChange={(e) =>
                    handleFieldChange('preferredLanguage', e.target.value)
                  }
                  placeholder="English"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Preferred Learning Style
                </label>
                <select
                  value={formValues.learningStyle}
                  onChange={(e) => handleFieldChange('learningStyle', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                >
                  <option value="Balanced">Balanced</option>
                  <option value="Hands-on & Project-based">Hands-on & Project-based</option>
                  <option value="Theory & Structured Reading">Theory & Structured Reading</option>
                  <option value="Visual & Guided Practice">Visual & Guided Practice</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Available Equipment & Resources
                </label>
                <input
                  type="text"
                  value={formValues.availableResources}
                  onChange={(e) =>
                    handleFieldChange('availableResources', e.target.value)
                  }
                  placeholder="e.g., Smartphone only, Mid-range laptop, Lab access"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  RAG Retrieval Engine
                </label>
                <select
                  value={formValues.ragEngine}
                  onChange={(e) => handleFieldChange('ragEngine', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                >
                  <option value="chromadb">ChromaDB</option>
                  <option value="faiss">FAISS</option>
                  <option value="hybrid">Hybrid (Both)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isGenerating}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-all hover:from-violet-500 hover:via-indigo-500 hover:to-blue-500 focus:outline-none focus:ring-2 focus:ring-violet-400/50 disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running Multi-Agent LangGraph Pipeline...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Universal AI Roadmap
            </>
          )}
        </button>
      </form>
    </section>
  )
}
