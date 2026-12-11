import { AlertTriangle, CheckCircle2, Clock, ListChecks, ShieldAlert, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { isLoggedIn } from '../lib/session'
import type { InstructionsOut } from '../types'

const buildRules = (d: InstructionsOut) => [
  `The assessment contains ${d.total_questions} questions.`,
  `The total duration is ${d.duration_minutes} minutes.`,
  `Every question carries one mark. You need ${d.passing_marks} out of ${d.total_marks} to pass.`,
  'Questions are specific to your selected job role.',
  'Questions are randomized for every attempt.',
  'Do not switch browser tabs during the assessment.',
  'Do not minimize the assessment window.',
  'Do not exit full-screen mode.',
  'The first detected violation results in a warning.',
  'The second detected violation terminates the assessment.',
  'Once terminated, you cannot restart the assessment.',
  'Your answers are saved automatically as you go.',
  'The assessment will be automatically submitted when time expires.',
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
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Navbar />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
        </main>
        <Footer />
      </div>
    )
  }

  if (!data) return null

  if (data.already_attempted) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Navbar />
        <main className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <ShieldAlert className="mx-auto text-amber-500" size={32} />
            <h1 className="mt-4 text-lg font-bold text-navy-900">Assessment Already Attempted</h1>
            <p className="mt-2 text-sm text-slate-600">
              Our records show an assessment attempt already exists for your account
              (status: {data.attempt_status}). It cannot be restarted.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 px-5 py-14">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Assessment Instructions</h1>
            <p className="mt-2 text-sm text-slate-500">
              Welcome, {data.candidate_name}. Please read carefully before you begin.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { icon: Target, label: 'Job Role', value: data.job_role },
              { icon: ListChecks, label: 'Questions', value: String(data.total_questions) },
              { icon: Clock, label: 'Duration', value: `${data.duration_minutes} min` },
              { icon: CheckCircle2, label: 'Passing Marks', value: `${data.passing_marks}/${data.total_marks}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
                <stat.icon className="mx-auto text-brand-600" size={18} />
                <p className="mt-2 text-sm font-bold text-navy-900">{stat.value}</p>
                <p className="text-xs text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertTriangle size={18} />
              <h2 className="text-sm font-bold">Assessment Rules</h2>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-amber-900">
              {buildRules(data).map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={handleStart}
              disabled={starting}
              className="rounded-full bg-navy-900 px-8 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-navy-800 disabled:opacity-60"
            >
              {starting ? 'Preparing...' : 'START ASSESSMENT'}
            </button>
            <p className="mt-3 text-xs text-slate-400">
              Clicking Start will request full-screen mode. The timer begins only after you start.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
