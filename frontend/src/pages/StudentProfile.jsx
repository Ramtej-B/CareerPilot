import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { parseSkillsInput } from '../services/api'

export default function StudentProfile() {
  const {
    formValues,
    setFormValues,
    planResult,
    isMutating,
    lastAdaptationNotice,
    handleAdaptRoadmap,
  } = useCareer()

  const [newSkill, setNewSkill] = useState('')
  const [skillLevel, setSkillLevel] = useState('intermediate')
  const [studyHours, setStudyHours] = useState(
    String(planResult?.user_profile?.study_hours || formValues.studyHours || 2)
  )
  const [duration, setDuration] = useState(
    String(planResult?.user_profile?.duration || formValues.duration || 30)
  )

  const profile = planResult?.user_profile
  const activeSkills = profile?.skills?.length
    ? profile.skills
    : parseSkillsInput(formValues.skillsInput)

  const onAddSkill = async (e) => {
    e.preventDefault()
    if (!newSkill.trim()) return
    const trimmed = newSkill.trim()
    const merged = Array.from(new Set([...activeSkills, trimmed]))
    setFormValues((prev) => ({ ...prev, skillsInput: merged.join(', ') }))
    if (planResult?.roadmap_id) {
      await handleAdaptRoadmap({
        event_type: 'skill_acquired',
        skill_name: trimmed,
        proficiency_level: skillLevel,
      })
    }
    setNewSkill('')
  }

  const onUpdatePacing = async (e) => {
    e.preventDefault()
    setFormValues((prev) => ({
      ...prev,
      studyHours: Number(studyHours),
      duration: Number(duration),
    }))
    if (planResult?.roadmap_id) {
      await handleAdaptRoadmap({
        event_type: 'schedule_change',
        study_hours: Number(studyHours),
        duration: Number(duration),
      })
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Student Profile & Onboarding
            </h2>
            <p className="text-xs text-slate-400">
              Manage your learning preferences, constraints, existing skills, and study commitment.
            </p>
          </div>
        </div>
        <Link
          to="/career-search"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-violet-500/40 hover:text-white"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          New Career Onboarding
        </Link>
      </div>

      {lastAdaptationNotice && (
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-200">
          {lastAdaptationNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Onboarding Context
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Target Goal</dt>
              <dd className="font-medium text-white text-right">
                {planResult?.career_goal || formValues.careerGoal || 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Education / Background</dt>
              <dd className="text-slate-200 text-right">
                {profile?.education_background || formValues.educationBackground || 'Not specified'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Proficiency Level</dt>
              <dd className="capitalize text-slate-200">
                {profile?.proficiency_level || formValues.proficiencyLevel || 'beginner'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Learning Style</dt>
              <dd className="capitalize text-slate-200">
                {profile?.learning_style || formValues.learningStyle || 'balanced'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Target Country</dt>
              <dd className="text-slate-200">
                {profile?.target_country || formValues.targetCountry || 'Global'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-2">
              <dt className="text-slate-400">Budget</dt>
              <dd className="text-slate-200">
                {profile?.learning_budget || formValues.learningBudget || 'Free / Low-cost'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-400">Available Equipment</dt>
              <dd className="text-slate-200 text-right">
                {profile?.available_resources || formValues.availableResources || 'Standard'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Study Commitment & Timeline
          </h3>
          <form onSubmit={onUpdatePacing} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Daily Study Hours
              </label>
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={studyHours}
                onChange={(e) => setStudyHours(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Target Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                max="1825"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isMutating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {isMutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {planResult ? 'Save & Adapt Roadmap Schedule' : 'Save Onboarding Preferences'}
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">
          Verified & Self-Reported Skills
        </h3>
        <div className="flex flex-wrap gap-2">
          {activeSkills.length > 0 ? (
            activeSkills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {sk}
              </span>
            ))
          ) : (
            <p className="text-xs text-slate-400">
              No existing skills added yet. Add skills below to update your skill gap profile.
            </p>
          )}
        </div>

        <form onSubmit={onAddSkill} className="flex flex-wrap gap-2 pt-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add an existing or newly acquired skill..."
            className="flex-1 min-w-[200px] rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <button
            type="submit"
            disabled={isMutating || !newSkill.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Skill
          </button>
        </form>
      </section>
    </div>
  )
}
