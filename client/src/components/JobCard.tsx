import { BriefcaseBusiness, CheckCircle2, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { JobRole } from '../types'
import { Panel, Skills } from './kit'
import { buttonClass } from './ui'

export default function JobCard({ job }: { job: JobRole }) {
  return (
    <Panel
      icon={BriefcaseBusiness}
      title={job.role_name}
      meta={`${job.rounds.length} round${job.rounds.length === 1 ? '' : 's'}`}
    >
      <p className="mb-3 text-sm text-ink-3">{job.description}</p>
      <Skills skills={job.required_skills} />
      <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
        <GraduationCap size={18} className="mt-1 shrink-0 text-accent-text" aria-hidden="true" />
        {job.qualification_requirements}
      </p>

      <div className="mt-4 mb-4 rounded-control border border-border-row bg-subtle px-4 py-3">
        <h3 className="text-xs font-semibold tracking-[0.03em] text-ink-2 uppercase">Selection Rounds</h3>
        <ul className="mt-2 space-y-1.5">
          {job.rounds.map((round) => (
            <li key={round.label} className="flex items-start gap-2 text-sm text-ink-3">
              <CheckCircle2 size={16} className="mt-1 shrink-0 text-accent-text" aria-hidden="true" />
              <span>
                <span className="font-semibold text-on-surface">{round.label}</span> · {round.summary}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* mt-auto keeps the buttons of neighbouring cards level. */}
      <Link
        to={`/apply?role=${encodeURIComponent(job.role_name)}`}
        className={`${buttonClass('primary')} mt-auto self-end`}
      >
        Apply for this Role
      </Link>
    </Panel>
  )
}
