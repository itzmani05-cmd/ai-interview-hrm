import { inputClass } from '../components/ui'
import { BriefcaseBusiness, GraduationCap, ListChecks, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import FileUpload from '../components/FileUpload'
import { ErrorNote, PageHeader, PageShell, Panel, Skills } from '../components/kit'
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

  const fieldClass = (field: keyof FormErrors) => `${inputClass} h-11 ${errors[field] ? '!border-danger-text' : ''}`

  const selectedJob = jobs.find((j) => j.role_name === form.job_role)
  const label = 'mb-1.5 block text-sm font-semibold text-on-surface'
  const star = (
    <span className="text-danger-fg" aria-hidden="true">
      {' '}
      *
    </span>
  )
  const a11y = (field: keyof FormErrors) => ({
    id: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
    'aria-required': true as const,
  })
  const fieldError = (field: keyof FormErrors) =>
    errors[field] ? (
      <p id={`${field}-error`} role="alert" className="mt-1 text-xs text-danger-text">
        {errors[field]}
      </p>
    ) : null

  // The form opens only from the Apply button, after the company and role information.
  if (!location.state?.seenIntro) return <Navigate to={`/apply${location.search}`} replace />

  return (
    <PageShell>
      <PageHeader title="Candidate Application" subtitle="Fill in your details and upload your resume to apply." />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel icon={UserRound} title="Your Details" subtitle="Use the email address and date of birth you will sign in with.">
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="full_name" className={label}>Full Name{star}</label>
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
                <label htmlFor="job_role" className={label}>Job Role{star}</label>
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
                <label htmlFor="email" className={label}>Email Address{star}</label>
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
                <label htmlFor="phone" className={label}>Phone Number{star}</label>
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
                <label htmlFor="dob" className={label}>Date of Birth{star}</label>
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
                <label htmlFor="aadhaar" className={label}>Aadhaar Number{star}</label>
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

              <div className="sm:col-span-2">
                <label id="resume-label" className={label}>Resume Upload{star}</label>
                <FileUpload file={resume} onChange={setResume} error={errors.resume} labelledBy="resume-label" />
              </div>
            </div>

            {submitError && (
              <div className="mt-4">
                <ErrorNote>{submitError}</ErrorNote>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border-row pt-4">
              <p className="min-w-0 flex-1 basis-64 text-xs text-ink-3">
                Aadhaar is used only to allow one assessment every 6 months; we keep just its last 4 digits readable.
              </p>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="ui-btn-cta ui-btn-arrow inline-flex w-full items-center justify-center gap-2 px-7 text-sm disabled:opacity-80 sm:w-auto"
              >
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </Panel>

        {selectedJob ? (
          <Panel icon={BriefcaseBusiness} title={selectedJob.role_name} subtitle="The role you are applying for">
            <p className="mb-3 text-sm text-ink-3">{selectedJob.description}</p>
            <Skills skills={selectedJob.required_skills} />
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
              <GraduationCap size={18} className="mt-1 shrink-0 text-accent-text" aria-hidden="true" />
              {selectedJob.qualification_requirements}
            </p>
            <ol className="mt-4 space-y-2 border-t border-border-row pt-4" aria-label="Selection rounds">
              {selectedJob.rounds.map((round, index) => (
                <li key={round.label} className="flex items-start gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-tint text-xs font-bold text-accent-text">
                    {index + 1}
                  </span>
                  <span className="text-ink-3">
                    <span className="block font-semibold text-on-surface">{round.label}</span>
                    {round.summary}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        ) : (
          <Panel icon={ListChecks} title="Role Details">
            <p className="text-sm text-ink-3">Select a job role to see what it needs and its selection rounds.</p>
          </Panel>
        )}
      </div>
    </PageShell>
  )
}
