import { Link } from 'react-router-dom'
import { GitBranch, Lock, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'
import { Badge, Card, EmptyState } from '../components/ui'

const TONES = {
  completed: 'green',
  in_progress: 'indigo',
  recommended_next: 'indigo',
  needs_improvement: 'amber',
  pending: 'neutral',
  locked: 'neutral',
}

const LABELS = {
  completed: 'Completed',
  in_progress: 'In progress',
  recommended_next: 'Recommended next',
  needs_improvement: 'Needs attention',
  pending: 'Not started',
  locked: 'Prerequisite required',
}

export default function SkillGraph() {
  const { planResult } = useCareer()

  if (!planResult) {
    return (
      <EmptyState
        icon={GitBranch}
        title="No skill roadmap yet"
        description="Create a career roadmap first to see how your skills connect and unlock one another."
        action={
          <Link
            to="/careers"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Sparkles className="h-4 w-4" />
            Create My Roadmap
          </Link>
        }
      />
    )
  }

  const skills = planResult.skill_list || []
  const edges = planResult.skill_dependencies || []
  const byId = Object.fromEntries(skills.map((s) => [s.id, s]))

  return (
    <div className="space-y-6">
      <Card padding="p-5" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Skill Roadmap — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
            {skills.length} skills ordered so foundations come before advanced topics.
          </p>
        </div>
        <Link
          to="/roadmap"
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Open Interactive Roadmap
        </Link>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {skills.map((skill, idx) => {
          const prereqs = (skill.prerequisite_ids || []).map((id) => byId[id]).filter(Boolean)
          const unlocks = edges
            .filter((e) => (e.from_skill_id || e.source) === skill.id)
            .map((e) => byId[e.to_skill_id || e.target])
            .filter(Boolean)

          return (
            <Card key={skill.id} padding="p-4" className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-medium capitalize text-gray-500 dark:text-slate-400">
                    #{idx + 1} • {skill.category?.replace(/_/g, ' ')}
                  </span>
                  <Badge tone={TONES[skill.status] || 'neutral'}>
                    {skill.status === 'locked' && <Lock className="h-2.5 w-2.5" />}
                    {LABELS[skill.status] || 'Not started'}
                  </Badge>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {skill.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-slate-400">
                  {skill.description}
                </p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3 text-xs dark:border-slate-800">
                <p>
                  <span className="text-gray-500 dark:text-slate-400">Learn first: </span>
                  {prereqs.length > 0 ? (
                    <span className="text-gray-800 dark:text-slate-200">
                      {prereqs.map((p) => p.name).join(', ')}
                    </span>
                  ) : (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      Ready to start
                    </span>
                  )}
                </p>
                <p>
                  <span className="text-gray-500 dark:text-slate-400">Unlocks: </span>
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {unlocks.length > 0 ? unlocks.map((u) => u.name).join(', ') : 'Final milestone'}
                  </span>
                </p>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
