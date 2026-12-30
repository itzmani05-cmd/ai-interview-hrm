import {
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import { ErrorNote, IconBadge, PageHeader, PageShell, Panel, Skills } from '../components/kit'
import { ABOUT, MISSION, RESPONSIBILITIES, VALUES, VISION } from '../data/company'
import type { JobRole } from '../types'

const VALUE_ICONS = [Lightbulb, ShieldCheck, Sparkles]

/** Shown before the application form: who Bigwigs is and what each role involves. */
export default function IntroPage() {
  const [searchParams] = useSearchParams()
  const chosen = searchParams.get('role')
  const [jobs, setJobs] = useState<JobRole[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    client
      .get<JobRole[]>('/api/jobs')
      .then((res) => setJobs(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load open positions right now.')))
  }, [])

  // Someone who came from a job card sees only that role.
  const shown = jobs.some((j) => j.role_name === chosen) ? jobs.filter((j) => j.role_name === chosen) : jobs
  const applyTo = chosen ? `/apply/form?role=${encodeURIComponent(chosen)}` : '/apply/form'

  return (
    <PageShell
      // Stays in view so candidates can apply from anywhere on the page.
      bar={
        <div className="sticky bottom-0 z-10 border-t border-border-base bg-surface-container-lowest/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-7">
            <p className="hidden text-sm text-ink-3 sm:block">Keep your resume ready: PDF, DOC or DOCX, up to 5 MB.</p>
            <Link
              to={applyTo}
              state={{ seenIntro: true }}
              className="ui-btn-cta ui-btn-arrow inline-flex w-full items-center justify-center gap-2 px-10 text-sm sm:w-auto"
            >
              Apply Now
            </Link>
          </div>
        </div>
      }
    >
      <PageHeader title="Get to know us before you apply" subtitle={ABOUT} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {error && <ErrorNote>{error}</ErrorNote>}
          {shown.map((job) => (
            <Panel key={job.role_id} icon={BriefcaseBusiness} title={job.role_name} subtitle={job.description}>
              {RESPONSIBILITIES[job.role_name] && (
                <>
                  <h3>Roles and Responsibilities</h3>
                  <ul className="mt-2 mb-4 space-y-1.5">
                    {RESPONSIBILITIES[job.role_name].map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-ink-2">
                        <CheckCircle2 size={17} className="mt-1 shrink-0 text-accent-text" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <Skills skills={job.required_skills} />
              <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
                <GraduationCap size={18} className="mt-1 shrink-0 text-accent-text" aria-hidden="true" />
                {job.qualification_requirements}
              </p>
              <ol
                className="mt-4 flex flex-wrap gap-2 rounded-control border border-border-row bg-subtle p-3"
                aria-label="Selection rounds"
              >
                {job.rounds.map((round, index) => (
                  <li key={round.label} className="flex items-center gap-2 pr-2 text-xs font-semibold text-on-surface">
                    <span className="flex size-6 items-center justify-center rounded-full bg-accent-tint text-accent-text">
                      {index + 1}
                    </span>
                    {round.label}
                  </li>
                ))}
              </ol>
            </Panel>
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel icon={Target} title="Our Mission">
            <p className="text-sm text-ink-3">{MISSION}</p>
          </Panel>
          <Panel icon={Eye} title="Our Vision">
            <p className="text-sm text-ink-3">{VISION}</p>
          </Panel>
          <Panel icon={HeartHandshake} title="Our Values">
            <ul className="space-y-4">
              {VALUES.map((value, index) => (
                <li key={value.name} className="flex items-start gap-3">
                  <IconBadge icon={VALUE_ICONS[index % VALUE_ICONS.length]} />
                  <div className="min-w-0">
                    <h3>{value.name}</h3>
                    <p className="text-sm text-ink-3">{value.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </PageShell>
  )
}
