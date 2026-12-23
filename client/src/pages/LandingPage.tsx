import { buttonClass } from '../components/ui'
import { motion } from 'framer-motion'
import { Brain, FileCheck2, Mail, ScanSearch, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import JobCard from '../components/JobCard'
import Navbar from '../components/Navbar'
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
    description: 'Shortlisted candidates take the rounds for their role, such as Basic English, Aptitude, Computer Knowledge and Typewriting.',
  },
]

export default function LandingPage() {
  const [jobs, setJobs] = useState<JobRole[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    client
      .get<JobRole[]>('/api/jobs')
      .then((res) => setJobs(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load open positions right now.')))
  }, [])

  return (
    <div className="app-panel flex min-h-full flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="auth-page relative overflow-hidden">
          <div className="mx-auto max-w-6xl px-5 py-24 text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary"
            >
              <Sparkles size={14} /> AI-Powered Recruitment
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="auth-hero"
            >
              Careers at BIGWIGS <span className="auth-keyword">WorkOS</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-on-surface-variant"
            >
              BIGWIGS TECHNOLOGIES PRIVATE LIMITED runs an end-to-end AI recruitment
              pipeline &mdash; from intelligent resume screening to a proctored online
              assessment &mdash; so every candidate gets a fast, fair and transparent
              hiring process.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-8"
            >
              <Link
                to="/apply"
                className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-7 text-sm"
              >
                Apply Now
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Open Positions */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-on-surface sm:text-3xl">Open Positions</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Choose a role and apply.
            </p>
          </div>

          {error && <p className="mt-8 text-center text-sm text-danger-text">{error}</p>}

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {jobs.map((job, i) => (
              <JobCard key={job.role_id} job={job} index={i} />
            ))}
          </div>
        </section>

        {/* Process */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-5">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-on-surface sm:text-3xl">
                Our Recruitment Process
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant">
                Fully automated, from application to result &mdash; no waiting on hold.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {PROCESS_STEPS.map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="rounded-surface border border-border-base bg-surface-container-lowest p-6 text-center shadow-sm"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <step.icon size={22} />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-on-surface">
                    Step {i + 1}: {step.title}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-4xl px-5 py-20 text-center">
          <h2 className="text-2xl font-bold text-on-surface sm:text-3xl">Ready to get started?</h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            Submit your application in minutes and let our AI handle the rest.
          </p>
          <Link
            to="/apply"
            className={`${buttonClass('primary')} mt-6`}
          >
            Apply Now
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  )
}
