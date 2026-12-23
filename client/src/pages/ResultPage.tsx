import { buttonClass } from '../components/ui'
import { AlertOctagon, CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { exitFullscreen } from '../hooks/useViolationMonitor'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { clearSession, getCandidateId, isLoggedIn } from '../lib/session'
import type { ResultOut } from '../types'

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; label: string }> = {
  PASSED: { icon: CheckCircle2, color: 'text-success-text', bg: 'bg-success-bg', label: 'Passed' },
  FAILED: { icon: XCircle, color: 'text-danger-text', bg: 'bg-danger-bg', label: 'Not Successful' },
  DISQUALIFIED: { icon: AlertOctagon, color: 'text-danger-text', bg: 'bg-danger-bg', label: 'Disqualified' },
  INCOMPLETE: { icon: Clock3, color: 'text-warning-text', bg: 'bg-warning-bg', label: 'Incomplete' },
  IN_PROGRESS: { icon: CheckCircle2, color: 'text-success-text', bg: 'bg-success-bg', label: 'Round passed' },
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
    <div className="app-panel flex min-h-full flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        {error && !result && (
          <div className="max-w-md text-center">
            <p className="rounded-lg bg-warning-bg p-4 text-sm text-warning-text">{error}</p>
            <button
              onClick={() => setRetryKey((k) => k + 1)}
              className={`${buttonClass('primary')} mt-4`}
            >
              Try Again
            </button>
          </div>
        )}

        {result && config && (
          <div className="w-full max-w-lg rounded-surface border border-border-base bg-surface-container-lowest p-8 text-center shadow-sm">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${config.bg} ${config.color}`}>
              <config.icon size={32} />
            </div>
            <h1 className="mt-5 text-xl font-bold text-on-surface">
              {result.overall_status === 'IN_PROGRESS' ? config.label : `Assessment ${config.label}`}
            </h1>

            <ul className="mt-6 space-y-2 text-left text-sm">
              {result.rounds.map((r) => (
                <li key={r.round} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-low p-4">
                  <span className="font-semibold text-on-surface">{r.label}</span>
                  <span className="text-right text-on-surface-variant">
                    {r.status === 'NOT_STARTED'
                      ? 'Not taken'
                      : r.words_per_minute != null
                        ? `${r.words_per_minute} WPM · ${r.accuracy}%`
                        : r.total_marks != null && `${r.obtained_marks}/${r.total_marks}`}
                    {r.status !== 'NOT_STARTED' && (
                      <span className={`ml-2 font-semibold ${r.status === 'PASSED' ? 'text-success-text' : 'text-danger-text'}`}>
                        {STATUS_CONFIG[r.status]?.label}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {result.next_round_label ? (
              <button
                onClick={() => navigate('/assessment/instructions')}
                className={`${buttonClass('primary')} mt-6`}
              >
                Continue to {result.next_round_label}
              </button>
            ) : (
              <p className="mt-6 text-xs text-outline">
                The result has also been sent to your registered email address. This assessment session is now
                closed.
              </p>
            )}
            <div className="mt-4">
              <button onClick={close} className={buttonClass('secondary')}>
                Close
              </button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
