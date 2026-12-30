import { CheckCircle2 } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { IconBadge, PageShell } from '../components/kit'
import { buttonClass } from '../components/ui'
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

  const details = [
    ['Candidate Name', data.candidate_name],
    ['Application ID', data.application_id],
    ['Job Role', data.job_role],
  ]

  return (
    <PageShell narrow>
      <section className="ui-card anim-pop overflow-hidden rounded-surface border border-border-base bg-surface-container-lowest">
        <header className="flex items-center gap-3 border-b border-border-row px-5 py-4">
          <IconBadge icon={CheckCircle2} tone="success" />
          <div className="min-w-0">
            <h1>Application submitted</h1>
            <p className="text-sm text-ink-3">We have received your details and resume.</p>
          </div>
        </header>

        <div className="px-5 py-4">
          <dl className="divide-y divide-border-row rounded-control border border-border-row bg-subtle px-4 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                <dt className="text-ink-3">{label}</dt>
                <dd className="min-w-0 font-semibold break-words text-on-surface">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm text-ink-3">
            {data.screening_enabled === false
              ? 'You can take the assessment now. Sign in with your registered email address and date of birth.'
              : 'Your resume is being reviewed by our AI-powered recruitment system. You will receive an update regarding your application through your registered email address.'}
          </p>
        </div>

        <footer className="flex flex-wrap justify-end gap-3 border-t border-border-row bg-subtle px-5 py-3">
          <Link to="/" className={buttonClass(data.screening_enabled === false ? 'secondary' : 'primary')}>
            Return to Home
          </Link>
          {data.screening_enabled === false && (
            <Link to="/login" className={buttonClass('primary')}>
              Start Assessment
            </Link>
          )}
        </footer>
      </section>
    </PageShell>
  )
}
