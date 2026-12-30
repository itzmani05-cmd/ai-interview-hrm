import { Brain, FileCheck2, Mail, ScanSearch } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import JobCard from '../components/JobCard'
import { ErrorNote, PageHeader, PageShell, Tile } from '../components/kit'
import type { JobRole } from '../types'

const PROCESS_STEPS = [
  {
    icon: FileCheck2,
    title: 'Apply Online',
    description: 'Submit your details and resume through our secure application form.',
  },
  {
    icon: ScanSearch,
    title: 'AI Resume Screening',
    description: 'Our AI engine matches your resume against the role requirements.',
  },
  {
    icon: Mail,
    title: 'Instant Notification',
    description: 'Receive your Round 1 outcome by email, shortlisted or otherwise.',
  },
  {
    icon: Brain,
    title: 'Online Assessment',
    description: 'Shortlisted candidates take the online rounds for their role.',
  },
]

export default function LandingPage() {
  const [jobs, setJobs] = useState<JobRole[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    client
      .get<JobRole[]>('/api/jobs')
      .then((res) => setJobs(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load open positions right now.')))
  }, [])

  return (
    <PageShell>
      <PageHeader
        title="Careers at Bigwigs"
        subtitle="From resume screening to a proctored online assessment: a fast, fair and transparent hiring process."
        action={
          <Link to="/apply" className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-6 text-sm">
            Apply Now
          </Link>
        }
      />

      <section aria-label="Our recruitment process" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PROCESS_STEPS.map((step, i) => (
          <Tile key={step.title} icon={step.icon} label={`Step ${i + 1}`} value={step.title} note={step.description} />
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="mt-2">Open Positions</h2>
        {error && <ErrorNote>{error}</ErrorNote>}
        {jobs?.length === 0 && <p className="text-sm text-ink-3">There are no open positions right now.</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          {jobs?.map((job) => (
            <JobCard key={job.role_id} job={job} />
          ))}
        </div>
      </section>
    </PageShell>
  )
}
