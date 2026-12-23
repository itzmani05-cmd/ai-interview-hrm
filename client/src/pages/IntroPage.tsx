import { CheckCircle2, Eye, GraduationCap, Lightbulb, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { ABOUT, MISSION, RESPONSIBILITIES, VALUES, VISION } from '../data/company'
import type { JobRole } from '../types'

const card = 'rounded-surface border border-border-base bg-surface-container-lowest p-6 shadow-sm'
const badge = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary'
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
  const applyButton = (
    <Link
      to={applyTo}
      state={{ seenIntro: true }}
      className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-10"
    >
      Apply Now
    </Link>
  )

  return (
    <div className="app-panel flex min-h-full flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-5 py-8">
        <header className={`${card} bg-linear-to-br from-primary/10 to-transparent px-6 py-10 text-center`}>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Careers at Bigwigs</p>
          <h1 className="page-title mt-2">Get to know us before you apply</h1>
          <p className="mx-auto mt-3 max-w-3xl text-on-surface-variant">{ABOUT}</p>
        </header>

        <section className="grid gap-5 md:grid-cols-2">
          {[
            { icon: Target, title: 'Our Mission', text: MISSION },
            { icon: Eye, title: 'Our Vision', text: VISION },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className={card}>
              <div className="flex items-center gap-3">
                <span className={badge}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h2>{title}</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{text}</p>
            </article>
          ))}
        </section>

        <section>
          <h2 className="text-center">Our Values</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {VALUES.map((value, index) => {
              const Icon = VALUE_ICONS[index % VALUE_ICONS.length]
              return (
                <article key={value.name} className={`${card} text-center`}>
                  <span className={badge}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="mt-3">{value.name}</h3>
                  <p className="mt-1 text-sm text-on-surface-variant">{value.text}</p>
                </article>
              )
            })}
          </div>
        </section>

        <section>
          <h2 className="text-center">Roles and Responsibilities</h2>
          {error && <p className="mt-3 text-center text-sm text-danger-text">{error}</p>}
          <div className={`mt-4 grid gap-5 ${shown.length > 1 ? 'md:grid-cols-2' : ''}`}>
            {shown.map((job) => (
              <article key={job.role_id} className={`${card} flex flex-col`}>
                <h3>{job.role_name}</h3>
                <p className="mt-1 text-sm text-on-surface-variant">{job.description}</p>
                <ul className="mt-4 mb-5 space-y-2">
                  {(RESPONSIBILITIES[job.role_name] ?? []).map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                {/* mt-auto keeps the two cards' footers level. */}
                <div className="mt-auto border-t border-border-base pt-4">
                  <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
                    {job.required_skills.map((skill) => (
                      <li key={skill} className="rounded-full bg-primary/10 px-3 py-0.5 text-xs text-primary">
                        {skill}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-start gap-2 text-sm">
                    <GraduationCap size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    {job.qualification_requirements}
                  </p>
                  <ol className="mt-3 flex flex-wrap gap-2" aria-label="Selection rounds">
                    {job.rounds.map((round, index) => (
                      <li key={round.label} className="rounded-full border border-border-base px-3 py-1 text-xs font-semibold">
                        {index + 1}. {round.label}
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Stays in view so candidates can apply from anywhere on the page. */}
      <div className="sticky bottom-0 border-t border-border-base bg-surface-container-lowest/95 px-5 py-3 text-center backdrop-blur">
        {applyButton}
      </div>
      <Footer />
    </div>
  )
}
