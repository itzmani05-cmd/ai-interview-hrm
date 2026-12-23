import { buttonClass } from '../components/ui'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import type { ApplicationConfirmation } from '../types'

function readSaved(): ApplicationConfirmation | undefined {
  try {
    const raw = sessionStorage.getItem('application-confirmation')
    return raw ? (JSON.parse(raw) as ApplicationConfirmation) : undefined
  } catch {
    return undefined
  }
}

export default function ConfirmationPage() {
  const location = useLocation()
  const data = (location.state as ApplicationConfirmation | null) ?? readSaved()

  if (!data) return <Navigate to="/apply" replace />

  return (
    <div className="app-panel flex min-h-full flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg rounded-surface border border-border-base bg-surface-container-lowest p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-bg text-success-text">
            <CheckCircle2 size={32} />
          </div>
          <h1 className="mt-5 text-xl font-bold text-on-surface">
            Your application has been submitted successfully!
          </h1>

          <div className="mt-6 space-y-2 rounded-xl bg-surface-container-low p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Candidate Name</span>
              <span className="font-semibold text-on-surface">{data.candidate_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Application ID</span>
              <span className="font-semibold text-on-surface">{data.application_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Job Role</span>
              <span className="font-semibold text-on-surface">{data.job_role}</span>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-on-surface-variant">
            {data.screening_enabled === false
              ? 'You can take the assessment now. Sign in with your registered email address and date of birth.'
              : 'Your resume is being reviewed by our AI-powered recruitment system. You will receive an update regarding your application through your registered email address.'}
          </p>

          {data.screening_enabled === false && (
            <Link
              to="/login"
              className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-7 text-sm mr-3 mt-7"
            >
              Start Assessment
            </Link>
          )}

          <Link
            to="/"
            className={`${buttonClass('primary')} mt-7`}
          >
            Return to Home
          </Link>
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}
