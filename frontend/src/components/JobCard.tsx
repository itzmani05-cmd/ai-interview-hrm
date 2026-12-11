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
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-lg"
    >
      <h3 className="text-xl font-bold text-navy-900">{job.role_name}</h3>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{job.description}</p>

      <div className="mt-5 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Assessment Covers
        </p>
        <ul className="mt-3 space-y-1.5">
          {job.assessment_topics.slice(0, 5).map((topic) => (
            <li key={topic} className="flex items-center gap-2 text-sm text-slate-600">
              <CheckCircle2 size={15} className="shrink-0 text-brand-500" />
              {topic}
            </li>
          ))}
        </ul>
      </div>

      <Link
        to={`/apply?role=${encodeURIComponent(job.role_name)}`}
        className="mt-6 inline-flex items-center justify-center rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
      >
        Apply for this Role
      </Link>
    </motion.div>
  )
}
