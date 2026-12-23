import Brand from '../components/Brand'
import { inputClass } from '../components/ui'
import { AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import FileUpload from '../components/FileUpload'
import Footer from '../components/Footer'
import type { JobRole } from '../types'

interface FormState {
  full_name: string
  job_role: string
  email: string
  dob: string
  phone: string
  aadhaar: string
}

type FormErrors = Partial<Record<keyof FormState | 'resume', string>>

const MIN_AGE = 18
const todayIso = () => new Date().toISOString().split('T')[0]
const latestDobIso = () => {
  const d = new Date()
  d.setFullYear(d.getFullYear() - MIN_AGE)
  return d.toISOString().split('T')[0]
}

export default function ApplicationPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const [jobs, setJobs] = useState<JobRole[]>([])
  const [form, setForm] = useState<FormState>({
    full_name: '',
    job_role: searchParams.get('role') ?? '',
    email: '',
    dob: '',
    phone: '',
    aadhaar: '',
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Please enter a valid email address.'
    if (!form.dob) next.dob = 'Please select your date of birth.'
    else if (form.dob >= todayIso()) next.dob = 'Date of birth must be in the past.'
    else if (form.dob < '1940-01-01') next.dob = 'Please enter a valid date of birth.'
    else if (form.dob > latestDobIso()) next.dob = `You must be at least ${MIN_AGE} years old to apply.`
    const phoneDigits = form.phone.replace(/\D/g, '')
    if (!/^\+?[0-9\s-]+$/.test(form.phone.trim()) || phoneDigits.length < 10 || phoneDigits.length > 15)
      next.phone = 'Enter a valid phone number (10-15 digits).'
    if (!/^[2-9]\d{11}$/.test(form.aadhaar.replace(/\s/g, ''))) next.aadhaar = 'Enter your 12-digit Aadhaar number.'
    if (!resume) next.resume = 'Please upload your resume.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    if (!validate() || !resume) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }

    setSubmitting(true)
    try {
      const payload = new FormData()
      payload.append('full_name', form.full_name.trim())
      payload.append('job_role', form.job_role)
      payload.append('email', form.email.trim())
      payload.append('dob', form.dob)
      payload.append('phone', form.phone.trim())
      payload.append('aadhaar', form.aadhaar.replace(/\s/g, ''))
      payload.append('resume', resume)

      const res = await client.post('/api/applications', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      sessionStorage.setItem('application-confirmation', JSON.stringify(res.data))
      navigate('/apply/success', { state: res.data })
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'We could not submit your application. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass = (field: keyof FormErrors) => `${inputClass} ${errors[field] ? 'border-danger-text' : ''}`

  const selectedJob = jobs.find((j) => j.role_name === form.job_role)
  const label = 'ui-label mb-1 block'
  const a11y = (field: keyof FormErrors) => ({
    id: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
    'aria-required': true as const,
  })
  const fieldError = (field: keyof FormErrors) =>
    errors[field] ? (
      <p id={`${field}-error`} role="alert" className="mt-0.5 text-xs text-danger-text">
        {errors[field]}
      </p>
    ) : null

  // The form opens only from the Apply button, after the company and role information.
  if (!location.state?.seenIntro) return <Navigate to={`/apply${location.search}`} replace />

  return (
    <div className="auth-page flex h-full flex-col overflow-hidden">
      <main className="flex flex-1 overflow-y-auto px-5">
        <div className="m-auto w-full max-w-5xl">
          <div className="text-center">
            <Brand fullLogo className="sm:[zoom:1.45]" />
            <h1 className="mt-4 text-xl font-bold text-on-surface sm:text-2xl">Candidate Application</h1>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-2 rounded-surface border border-border-base bg-surface-container-lowest p-4 shadow-sm"
          >
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="full_name" className={label}>Full Name</label>
                <input
                  {...a11y('full_name')}
                  className={fieldClass('full_name')}
                  value={form.full_name}
                  onChange={(e) => update('full_name', e.target.value)}
                  placeholder="e.g. Priya Sharma"
                />
                {fieldError('full_name')}
              </div>

              <div>
                <label htmlFor="job_role" className={label}>Job Role</label>
                <select
                  {...a11y('job_role')}
                  className={fieldClass('job_role')}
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
                {fieldError('job_role')}
              </div>

              <div>
                <label htmlFor="email" className={label}>Email Address</label>
                <input
                  type="email"
                  {...a11y('email')}
                  className={fieldClass('email')}
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="you@example.com"
                />
                {fieldError('email')}
              </div>

              <div>
                <label htmlFor="phone" className={label}>Phone Number</label>
                <input
                  type="tel"
                  {...a11y('phone')}
                  className={fieldClass('phone')}
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                />
                {fieldError('phone')}
              </div>

              <div>
                <label htmlFor="dob" className={label}>Date of Birth</label>
                <input
                  type="date"
                  min="1940-01-01"
                  max={latestDobIso()}
                  {...a11y('dob')}
                  className={fieldClass('dob')}
                  value={form.dob}
                  onChange={(e) => update('dob', e.target.value)}
                />
                {fieldError('dob')}
              </div>

              <div>
                <label htmlFor="aadhaar" className={label}>Aadhaar Number</label>
                <input
                  {...a11y('aadhaar')}
                  className={fieldClass('aadhaar')}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={14}
                  value={form.aadhaar}
                  onChange={(e) =>
                    // Digits only, shown in groups of four as on the card.
                    update('aadhaar', e.target.value.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 '))
                  }
                  placeholder="1234 5678 9012"
                />
                {fieldError('aadhaar')}
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label id="resume-label" className={label}>Resume Upload</label>
                <FileUpload file={resume} onChange={setResume} error={errors.resume} labelledBy="resume-label" />
              </div>
            </div>

            {selectedJob && (
              <div className="mt-3 rounded-lg border border-border-base bg-surface-container-low px-3 py-2">
                <div className="text-xs leading-relaxed text-on-surface-variant">
                  <span className="font-semibold text-on-surface">{selectedJob.role_name}:</span>{' '}
                  {selectedJob.description}
                <div className="ml-2 inline-flex flex-wrap gap-1.5 align-middle">
                  {selectedJob.required_skills.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                </div>
              </div>
            )}

            {submitError && (
              <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-danger-bg p-2.5 text-xs text-danger-text">
                <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-7 text-sm mt-3 w-full"
            >
              {submitting ? 'Submitting Application...' : 'Submit Application'}
            </button>

            <p className="mt-2 text-center text-xs leading-snug text-on-surface-variant">
              Aadhaar is used only to allow one assessment every 6 months; we keep just its last 4 digits readable.
            </p>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  )
}
