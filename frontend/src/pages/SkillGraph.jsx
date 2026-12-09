import { Link } from 'react-router-dom'
import { GitBranch, Lock, Sparkles } from 'lucide-react'
import { useCareer } from '../context/CareerContext'

const STATUS_BADGE = {
  completed: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  in_progress: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
  recommended_next: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  needs_improvement: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  pending: 'border-slate-700 bg-slate-800/80 text-slate-300',
  locked: 'border-slate-800 bg-slate-950 text-slate-500',
}

export default function SkillGraph() {
  const { planResult } = useCareer()

  if (!planResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-800 bg-[#0b1120]/70 p-8 text-center">
        <GitBranch className="mx-auto h-10 w-10 text-violet-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No Skill Dependency Graph Yet
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Generate a roadmap first to inspect the topological prerequisite DAG and competency dependencies.
        </p>
        <Link
          to="/career-search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Sparkles className="h-4 w-4" />
          Generate Roadmap
        </Link>
      </div>
    )
  }

  const skills = planResult.skill_list || []
  const edges = planResult.skill_dependencies || []
  const byId = Object.fromEntries(skills.map((s) => [s.id, s]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Skill Dependency Graph (DAG) — {planResult.career_goal}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {skills.length} competencies • {edges.length} prerequisite edges • Topologically ordered to prevent cyclic dependencies.
          </p>
        </div>
        <Link
          to="/roadmap"
          className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-violet-500/40"
        >
          Open Full Roadmap
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {skills.map((skill, idx) => {
          const badge = STATUS_BADGE[skill.status] || STATUS_BADGE.pending
          const prereqs = (skill.prerequisite_ids || []).map((id) => byId[id]).filter(Boolean)
          const unlocks = edges
            .filter((e) => e.from_skill_id === skill.id)
            .map((e) => byId[e.to_skill_id])
            .filter(Boolean)

          return (
            <div
              key={skill.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500">
                    #{idx + 1} • {skill.category.replace(/_/g, ' ')}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${badge}`}>
                    {skill.status === 'locked' && <Lock className="h-2.5 w-2.5" />}
                    {skill.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-white">{skill.name}</h3>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">{skill.description}</p>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3 text-[11px]">
                <div>
                  <span className="text-slate-500">Requires: </span>
                  {prereqs.length > 0 ? (
                    <span className="text-slate-200">
                      {prereqs.map((p) => p.name).join(', ')}
                    </span>
                  ) : (
                    <span className="text-emerald-400">None (Entry Node)</span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500">Unlocks: </span>
                  {unlocks.length > 0 ? (
                    <span className="text-violet-300">
                      {unlocks.map((u) => u.name).join(', ')}
                    </span>
                  ) : (
                    <span className="text-slate-400">Terminal / Capstone Skill</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
