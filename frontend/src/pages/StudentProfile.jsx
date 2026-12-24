import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Plus, Sparkles, UserCheck } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { parseSkillsInput } from '../services/api'
import { Badge, Button, Card, NotificationBanner } from '../components/ui'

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
    setFormValues((prev) => ({ ...prev, studyHours, duration }))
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
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">My Profile</h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Manage your learning preferences, skills, and daily study commitment.
            </p>
          </div>
        </div>
        <Link
          to="/careers"
          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          New Career Plan
        </Link>
      </Card>

      {lastAdaptationNotice && <NotificationBanner tone="info">{lastAdaptationNotice}</NotificationBanner>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Background</h3>
          <dl className="space-y-2.5 text-xs">
            {[
              ['Target Goal', planResult?.career_goal || formValues.careerGoal || 'Not set'],
              ['Education', profile?.education_background || formValues.educationBackground || 'Not specified'],
              ['Experience Level', profile?.proficiency_level || formValues.proficiencyLevel || 'Beginner'],
              ['Learning Style', profile?.learning_style || formValues.learningStyle || 'Balanced'],
              ['Country', profile?.target_country || formValues.targetCountry || 'Global'],
              ['Budget', profile?.learning_budget || formValues.learningBudget || 'Flexible'],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex justify-between gap-2 border-b border-gray-100 pb-2 last:border-b-0 last:pb-0 dark:border-slate-800"
              >
                <dt className="text-gray-500 dark:text-slate-400">{label}</dt>
                <dd className="text-right font-medium capitalize text-gray-900 dark:text-gray-100">
                  {val}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <form onSubmit={onUpdatePacing} className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Study Schedule
            </h3>
            <div>
              <label className="mb-1 block text-xs text-gray-600 dark:text-slate-300">
                Daily study hours
              </label>
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={studyHours}
                onChange={(e) => setStudyHours(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-600 dark:text-slate-300">
                Target days
              </label>
              <input
                type="number"
                min="1"
                max="1825"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
              />
            </div>
            <Button type="submit" disabled={isMutating} className="w-full">
              {isMutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {planResult ? 'Save & Update Schedule' : 'Save Preferences'}
            </Button>
          </form>
        </Card>
      </div>

      <Card className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Your Skills</h3>
        <div className="flex flex-wrap gap-2">
          {activeSkills.length > 0 ? (
            activeSkills.map((sk) => (
              <Badge key={sk} tone="green">
                <CheckCircle2 className="h-3 w-3" />
                {sk}
              </Badge>
            ))
          ) : (
            <p className="text-xs text-gray-500 dark:text-slate-400">
              No skills added yet. Add skills you already know below.
            </p>
          )}
        </div>

        <form onSubmit={onAddSkill} className="flex flex-wrap gap-2 pt-1">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add a skill..."
            className="min-w-[180px] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
          />
          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <Button type="submit" variant="secondary" size="sm" disabled={isMutating || !newSkill.trim()}>
            <Plus className="h-3.5 w-3.5" />
            Add Skill
          </Button>
        </form>
      </Card>
    </div>
  )
}
