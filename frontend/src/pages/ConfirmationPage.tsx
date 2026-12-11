import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import type { ApplicationConfirmation } from '../types'

export default function ConfirmationPage() {
  const location = useLocation()
  const data = location.state as ApplicationConfirmation | undefined

  if (!data) return <Navigate to="/apply" replace />

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 size={32} />
          </div>
          <h1 className="mt-5 text-xl font-bold text-navy-900">
            Your application has been submitted successfully!
          </h1>

          <div className="mt-6 space-y-2 rounded-xl bg-slate-50 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Candidate Name</span>
              <span className="font-semibold text-slate-800">{data.candidate_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Application ID</span>
              <span className="font-semibold text-slate-800">{data.application_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Job Role</span>
              <span className="font-semibold text-slate-800">{data.job_role}</span>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-600">
            Your resume is being reviewed by our AI-powered recruitment system. You will
            receive an update regarding your application through your registered email address.
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex items-center justify-center rounded-full bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
          >
            Return to Home
          </Link>
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}
