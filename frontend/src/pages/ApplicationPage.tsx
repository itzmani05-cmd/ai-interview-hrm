import { AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import FileUpload from '../components/FileUpload'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import type { JobRole } from '../types'

interface FormState {
  full_name: string
  job_role: string
  email: string
  dob: string
  phone: string
}

type FormErrors = Partial<Record<keyof FormState | 'resume', string>>

const todayIso = () => new Date().toISOString().split('T')[0]

export default function ApplicationPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [jobs, setJobs] = useState<JobRole[]>([])
  const [form, setForm] = useState<FormState>({
    full_name: '',
    job_role: searchParams.get('role') ?? '',
    email: '',
    dob: '',
    phone: '',
  })
  const [resume, setResume] = useState<File | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    client.get<JobRole[]>('/api/jobs').then((res) => setJobs(res.data))
  }, [])

  const update = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const validate = (): boolean => {
    const next: FormErrors = {}
    if (form.full_name.trim().length < 2) next.full_name = 'Please enter your full name.'
    if (!form.job_role) next.job_role = 'Please select a job role.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Please enter a valid email address.'
    if (!form.dob) next.dob = 'Please select your date of birth.'
    else if (form.dob >= todayIso()) next.dob = 'Date of birth must be in the past.'
    if (!/^\+?[0-9\s-]{7,20}$/.test(form.phone)) next.phone = 'Please enter a valid phone number with country code.'
    if (!resume) next.resume = 'Please upload your resume.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    if (!validate() || !resume) return

    setSubmitting(true)
    try {
      const payload = new FormData()
      payload.append('full_name', form.full_name.trim())
      payload.append('job_role', form.job_role)
      payload.append('email', form.email.trim())
      payload.append('dob', form.dob)
      payload.append('phone', form.phone.trim())
      payload.append('resume', resume)

      const res = await client.post('/api/applications', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      navigate('/apply/success', { state: res.data })
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'We could not submit your application. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (field: keyof FormErrors) =>
    `w-full rounded-lg border px-4 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-brand-500/30 ${
      errors[field] ? 'border-red-400 focus:border-red-400' : 'border-slate-300 focus:border-brand-500'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 px-5 py-14">
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Candidate Application</h1>
            <p className="mt-2 text-sm text-slate-500">
              Fill in your details below to apply. All fields are required.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Name</label>
              <input
                className={inputClass('full_name')}
                value={form.full_name}
                onChange={(e) => update('full_name', e.target.value)}
                placeholder="e.g. Priya Sharma"
              />
              {errors.full_name && <p className="mt-1 text-xs text-red-600">{errors.full_name}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Job Role</label>
              <select
                className={inputClass('job_role')}
                value={form.job_role}
                onChange={(e) => update('job_role', e.target.value)}
              >
                <option value="">Select a role</option>
                {jobs.map((job) => (
                  <option key={job.role_id} value={job.role_name}>
                    {job.role_name}
                  </option>
                ))}
              </select>
              {errors.job_role && <p className="mt-1 text-xs text-red-600">{errors.job_role}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email Address</label>
              <input
                type="email"
                className={inputClass('email')}
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@example.com"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Date of Birth</label>
                <input
                  type="date"
                  max={todayIso()}
                  className={inputClass('dob')}
                  value={form.dob}
                  onChange={(e) => update('dob', e.target.value)}
                />
                {errors.dob && <p className="mt-1 text-xs text-red-600">{errors.dob}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  className={inputClass('phone')}
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Resume Upload</label>
              <FileUpload file={resume} onChange={setResume} error={errors.resume} />
            </div>

            {submitError && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Submitting Application...' : 'Submit Application'}
            </button>

            <p className="text-center text-xs text-slate-400">
              Your date of birth and resume are kept private and are never shared publicly. By
              submitting, you consent to BIGWIGS WORKOS processing your data for recruitment
              purposes only.
            </p>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  )
}
