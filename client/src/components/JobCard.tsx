import { buttonClass } from './ui'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { JobRole } from '../types'

export default function JobCard({ job, index }: { job: JobRole; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className="flex flex-col rounded-surface border border-border-base bg-surface-container-lowest p-7 shadow-sm transition hover:shadow-lg"
    >
      <h3 className="text-xl font-bold text-on-surface">{job.role_name}</h3>
      <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{job.description}</p>

      <p className="mt-4 text-sm text-on-surface-variant">
        <span className="font-semibold text-on-surface">Skills:</span> {job.required_skills.join(', ')}
      </p>
      <p className="mt-2 text-sm text-on-surface-variant">
        <span className="font-semibold text-on-surface">Qualification:</span> {job.qualification_requirements}
      </p>

      <div className="mt-5 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-outline">
          Selection Rounds
        </p>
        <ul className="mt-3 space-y-1.5">
          {job.rounds.map((round) => (
            <li key={round.label} className="flex items-start gap-2 text-sm text-on-surface-variant">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-primary" />
              <span>
                <span className="font-medium">{round.label}</span> · {round.summary}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        to={`/apply?role=${encodeURIComponent(job.role_name)}`}
        className={`${buttonClass('primary')} mt-6`}
      >
        Apply for this Role
      </Link>
    </motion.div>
  )
}
