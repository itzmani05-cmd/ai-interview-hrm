import { buttonClass } from '../components/ui'
import { AlertOctagon, CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { exitFullscreen } from '../hooks/useViolationMonitor'
import client, { getApiErrorMessage } from '../api/client'
import { ErrorNote, IconBadge, PageShell, Pill, type Tone } from '../components/kit'
import { clearSession, getCandidateId, isLoggedIn } from '../lib/session'
import type { ResultOut } from '../types'

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle2; tone: Tone; label: string }> = {
  PASSED: { icon: CheckCircle2, tone: 'success', label: 'Passed' },
  FAILED: { icon: XCircle, tone: 'danger', label: 'Not Successful' },
  DISQUALIFIED: { icon: AlertOctagon, tone: 'danger', label: 'Disqualified' },
  INCOMPLETE: { icon: Clock3, tone: 'warning', label: 'Incomplete' },
  IN_PROGRESS: { icon: CheckCircle2, tone: 'success', label: 'Round passed' },
}

export default function ResultPage() {
  const navigate = useNavigate()
  const [result, setResult] = useState<ResultOut | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }
    const candidateId = getCandidateId()
    if (!candidateId) {
      setError('We could not find your candidate record for this session.')
      return
    }
    client
      .get<ResultOut>(`/api/results/${candidateId}`)
      .then((res) => {
        setResult(res.data)
        // Stay signed in while there are rounds left to take.
        if (res.data.overall_status !== 'IN_PROGRESS') clearSession()
      })
      .catch((err) =>
        setError(
          getApiErrorMessage(
            err,
            'Your result is still being processed. Please check your email shortly, or try again in a moment.',
          ),
        ),
      )
  }, [navigate, retryKey])

  // Signs out and leaves. Browsers only let a page close a tab it opened itself,
  // so otherwise the candidate lands on the careers page.
  const close = async () => {
    await exitFullscreen().catch(() => {})
    clearSession()
    window.close()
    navigate('/careers', { replace: true })
  }

  const config = result ? STATUS_CONFIG[result.overall_status] : null

  return (
    <PageShell narrow>
      {error && !result && (
        <div className="flex flex-col items-center gap-4">
          <ErrorNote>{error}</ErrorNote>
          <button type="button" onClick={() => setRetryKey((k) => k + 1)} className={buttonClass('primary')}>
            Try Again
          </button>
        </div>
      )}

      {result && config && (
        <section className="ui-card anim-pop overflow-hidden rounded-surface border border-border-base bg-surface-container-lowest">
          <header className="flex items-center gap-3 border-b border-border-row px-5 py-4">
            <IconBadge icon={config.icon} tone={config.tone} />
            <div className="min-w-0">
              <h1>{result.overall_status === 'IN_PROGRESS' ? config.label : `Assessment ${config.label}`}</h1>
              <p className="text-sm text-ink-3">
                {result.candidate_name} · {result.job_role}
              </p>
            </div>
          </header>

          <ul className="divide-y divide-border-row px-5 text-sm">
            {result.rounds.map((r) => {
              const status = STATUS_CONFIG[r.status]
              const taken = r.status !== 'NOT_STARTED'
              return (
                <li key={r.round} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5">
                  <span className="font-semibold text-on-surface">{r.label}</span>
                  <span className="flex items-center gap-3 text-ink-3 tabular-nums">
                    {!taken
                      ? 'Not taken'
                      : r.words_per_minute != null
                        ? `${r.words_per_minute} WPM · ${r.accuracy}%`
                        : r.total_marks != null && `${r.obtained_marks}/${r.total_marks}`}
                    {taken && status && (
                      <Pill tone={r.status === 'PASSED' ? 'success' : 'danger'}>{status.label}</Pill>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>

          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-border-row bg-subtle px-5 py-3">
            {!result.next_round_label && (
              <p className="min-w-0 flex-1 basis-64 text-xs text-ink-3">
                The result has also been sent to your registered email address. This assessment session is now closed.
              </p>
            )}
            <button type="button" onClick={close} className={buttonClass('secondary')}>
              Close
            </button>
            {result.next_round_label && (
              <button
                type="button"
                onClick={() => navigate('/assessment/instructions')}
                className={buttonClass('primary')}
              >
                Continue to {result.next_round_label}
              </button>
            )}
          </footer>
        </section>
      )}
    </PageShell>
  )
}
