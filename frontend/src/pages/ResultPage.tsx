import { AlertOctagon, CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { clearSession, getCandidateId, isLoggedIn } from '../lib/session'
import type { ResultOut } from '../types'

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; label: string }> = {
  PASSED: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100', label: 'Passed' },
  FAILED: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-100', label: 'Not Successful' },
  DISQUALIFIED: { icon: AlertOctagon, color: 'text-red-600', bg: 'bg-red-100', label: 'Disqualified' },
  INCOMPLETE: { icon: Clock3, color: 'text-amber-600', bg: 'bg-amber-100', label: 'Incomplete' },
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
        clearSession()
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

  const config = result ? STATUS_CONFIG[result.final_status] : null

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        {error && !result && (
          <div className="max-w-md text-center">
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-700">{error}</p>
            <button
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-4 rounded-full bg-navy-900 px-5 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {result && config && (
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${config.bg} ${config.color}`}>
              <config.icon size={32} />
            </div>
            <h1 className="mt-5 text-xl font-bold text-navy-900">Assessment {config.label}</h1>
            <p className="mt-2 text-sm text-slate-500">
              Your result has also been sent to your registered email address.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 text-left text-sm">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Marks Obtained</p>
                <p className="mt-1 text-lg font-bold text-navy-900">
                  {result.obtained_marks}/{result.total_marks}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Percentage</p>
                <p className="mt-1 text-lg font-bold text-navy-900">{result.percentage}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Correct Answers</p>
                <p className="mt-1 text-lg font-bold text-navy-900">{result.correct_answers}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-slate-500">Unanswered</p>
                <p className="mt-1 text-lg font-bold text-navy-900">{result.unanswered_questions}</p>
              </div>
            </div>

            <p className="mt-6 text-xs text-slate-400">
              Further recruitment updates, if applicable, will be communicated through your
              registered email address. This assessment session is now closed.
            </p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
