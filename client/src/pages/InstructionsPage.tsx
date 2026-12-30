import { AlertTriangle, BriefcaseBusiness, CheckCircle2, Clock, ListChecks, Route } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import { ErrorNote, PageHeader, PageShell, Panel, RoundSteps, Tile } from '../components/kit'
import { requestFullscreen } from '../hooks/useViolationMonitor'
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
      await requestFullscreen()
      await navigate('/assessment', { state: { fromInstructions: true } })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not start the assessment.'))
    } finally {
      setStarting(false)
    }
  }

  if (error) {
    return (
      <PageShell narrow>
        <ErrorNote>{error}</ErrorNote>
      </PageShell>
    )
  }

  if (!data) return null

  // Every round is finished (or one was failed): the result page has the detail.
  if (!data.round) return <Navigate to="/result" replace />

  const tiles = [
    { icon: BriefcaseBusiness, label: 'Job Role', value: data.job_role },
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
  ]

  return (
    <PageShell>
      <PageHeader
        title={`${data.round_label} Round`}
        subtitle={`Welcome, ${data.candidate_name}. Please read carefully before you begin.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Tile key={tile.label} {...tile} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel icon={AlertTriangle} title="Round Rules" subtitle="Breaking a rule can end your assessment.">
          <ol className="space-y-2.5">
            {buildRules(data).map((rule, index) => (
              <li key={rule} className="flex items-start gap-3 text-sm text-ink-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-tint text-xs font-bold text-accent-text">
                  {index + 1}
                </span>
                {rule}
              </li>
            ))}
          </ol>
        </Panel>

        <Panel icon={Route} title="Your Rounds" subtitle="Pass each round to open the next.">
          <RoundSteps rounds={data.rounds} current={data.round} />
          <div className="mt-auto pt-5">
            <button
              type="button"
              onClick={handleStart}
              disabled={starting}
              aria-busy={starting}
              className="ui-btn-cta ui-btn-arrow flex w-full items-center justify-center gap-2 px-7 text-sm"
            >
              {starting ? 'Preparing...' : data.in_progress ? 'Resume Round' : 'Start Round'}
            </button>
            <p className="mt-2.5 text-center text-xs text-ink-3">
              Clicking Start will request full-screen mode. The timer begins only after you start.
            </p>
          </div>
        </Panel>
      </div>
    </PageShell>
  )
}
