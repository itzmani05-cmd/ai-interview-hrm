import { AlertTriangle, CheckCircle2, Clock, ListChecks, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { isLoggedIn } from '../lib/session'
import type { InstructionsOut } from '../types'

const buildRules = (d: InstructionsOut) => [
  `This round lasts ${d.duration_minutes} minutes.`,
  ...(d.round === 'typing'
    ? [
        'Copy the passage shown on screen. Keep typing until the timer ends or you finish the passage.',
        `You need at least ${d.min_wpm} words per minute with ${d.min_accuracy}% accuracy.`,
        'Copy and paste are disabled.',
      ]
    : [
        `It has ${d.total_questions} questions of one mark each. You need ${d.passing_marks} to pass.`,
        'Questions are randomized and your answers are saved as you go.',
      ]),
  'You must pass this round to reach the next one.',
  'Do not switch tabs, minimize the window or exit full-screen mode.',
  'The first violation is a warning. The second ends your assessment for good.',
  'The round is submitted automatically when time expires.',
]

export default function InstructionsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<InstructionsOut | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }
    client
      .get<InstructionsOut>('/api/assessment/instructions')
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load assessment instructions.')))
  }, [navigate])

  const handleStart = async () => {
    setStarting(true)
    setError(null)
    try {
      await navigate('/assessment', { state: { fromInstructions: true } })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not start the assessment.'))
    } finally {
      setStarting(false)
    }
  }

  if (error) {
    return (
      <div className="app-panel flex min-h-full flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="rounded-lg bg-danger-bg p-4 text-sm text-danger-text">{error}</p>
        </main>
        <Footer />
      </div>
    )
  }

  if (!data) return null

  // Every round is finished (or one was failed): the result page has the detail.
  if (!data.round) return <Navigate to="/result" replace />

  return (
    <div className="app-panel flex min-h-full flex-col">
      <Navbar />
      <main className="flex-1 px-5 py-14">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">{data.round_label} Round</h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Welcome, {data.candidate_name}. Please read carefully before you begin.
            </p>
          </div>

          <ol className="mt-6 flex flex-wrap justify-center gap-2">
            {data.rounds.map((r, index) => (
              <li
                key={r.round}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
                  r.round === data.round
                    ? 'border-primary bg-primary text-white'
                    : r.status === 'PASSED'
                      ? 'border-success bg-success-bg text-success-text'
                      : 'border-border-base bg-surface-container-lowest text-on-surface-variant'
                }`}
              >
                {index + 1}. {r.label}
                {r.status === 'PASSED' && ' ✓'}
              </li>
            ))}
          </ol>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { icon: Target, label: 'Job Role', value: data.job_role },
              { icon: Clock, label: 'Duration', value: `${data.duration_minutes} min` },
              ...(data.round === 'typing'
                ? [
                    { icon: ListChecks, label: 'Minimum speed', value: `${data.min_wpm} WPM` },
                    { icon: CheckCircle2, label: 'Minimum accuracy', value: `${data.min_accuracy}%` },
                  ]
                : [
                    { icon: ListChecks, label: 'Questions', value: String(data.total_questions) },
                    { icon: CheckCircle2, label: 'Passing Marks', value: `${data.passing_marks}/${data.total_questions}` },
                  ]),
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border-base bg-surface-container-lowest p-4 text-center">
                <stat.icon className="mx-auto text-primary" size={18} />
                <p className="mt-2 text-sm font-bold text-on-surface">{stat.value}</p>
                <p className="text-xs text-on-surface-variant">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-surface border border-warning bg-warning-bg p-6">
            <div className="flex items-center gap-2 text-warning-text">
              <AlertTriangle size={18} />
              <h2 className="text-sm font-bold">Round Rules</h2>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-warning-text">
              {buildRules(data).map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={handleStart}
              disabled={starting}
              className="ui-btn-cta ui-btn-arrow inline-flex items-center justify-center gap-2 px-7 text-sm"
            >
              {starting ? 'Preparing...' : data.in_progress ? 'RESUME ROUND' : 'START ROUND'}
            </button>
            <p className="mt-3 text-xs text-outline">
              Clicking Start will request full-screen mode. The timer begins only after you start.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
