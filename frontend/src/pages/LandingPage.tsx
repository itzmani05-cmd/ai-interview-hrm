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
    description: 'Shortlisted candidates complete a 45-minute role-specific assessment.',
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
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-navy-900 to-navy-800 text-white">
          <div className="mx-auto max-w-6xl px-5 py-24 text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-brand-300"
            >
              <Sparkles size={14} /> AI-Powered Recruitment
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl font-bold tracking-tight sm:text-5xl"
            >
              Careers at BIGWIGS WORKOS
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300"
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
                className="inline-flex items-center justify-center rounded-full bg-brand-600 px-7 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-brand-500"
              >
                Apply Now
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Open Positions */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">Open Positions</h2>
            <p className="mt-2 text-sm text-slate-500">
              Two roles are currently open for application.
            </p>
          </div>

          {error && <p className="mt-8 text-center text-sm text-red-600">{error}</p>}

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {jobs.map((job, i) => (
              <JobCard key={job.role_id} job={job} index={i} />
            ))}
          </div>
        </section>

        {/* Process */}
        <section className="bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">
                Our Recruitment Process
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Fully automated, from application to result &mdash; two rounds, no waiting on hold.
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
                  className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
                    <step.icon size={22} />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-navy-900">
                    Step {i + 1}: {step.title}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-4xl px-5 py-20 text-center">
          <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">Ready to get started?</h2>
          <p className="mt-2 text-sm text-slate-500">
            Submit your application in minutes and let our AI handle the rest.
          </p>
          <Link
            to="/apply"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-navy-900 px-7 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-navy-800"
          >
            Apply Now
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  )
}
