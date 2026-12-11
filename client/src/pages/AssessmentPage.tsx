import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import QuestionNav from '../components/QuestionNav'
import ViolationModal from '../components/ViolationModal'
import { useCountdown } from '../hooks/useCountdown'
import { requestFullscreen, useViolationMonitor } from '../hooks/useViolationMonitor'
import { getCandidateId, isLoggedIn } from '../lib/session'
import type { QuestionOut, ViolationOut } from '../types'

const ATTEMPT_STORAGE_KEY = 'bigwigs_attempt_id'
const MAX_VIOLATIONS = 2

export default function AssessmentPage() {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [questions, setQuestions] = useState<QuestionOut[]>([])
  const [endTimeIso, setEndTimeIso] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [attemptStatus, setAttemptStatus] = useState<'IN_PROGRESS' | 'COMPLETED' | 'DISQUALIFIED' | 'INCOMPLETE'>(
    'IN_PROGRESS',
  )
  const [activeViolation, setActiveViolation] = useState<ViolationOut | null>(null)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isActive = attemptStatus === 'IN_PROGRESS' && !activeViolation

  // --- Boot: resume an in-progress attempt, or start a fresh one ---
  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }

    const boot = async () => {
      try {
        if (containerRef.current) await requestFullscreen(containerRef.current)
      } catch {
        // Fullscreen can be denied by the browser/user; proceed anyway, the
        // exit-fullscreen violation check simply won't have anything to detect.
      }

      const existingAttemptId = sessionStorage.getItem(ATTEMPT_STORAGE_KEY)
      try {
        if (existingAttemptId) {
          const [questionsRes, statusRes] = await Promise.all([
            client.get(`/api/assessment/questions`, { params: { attempt_id: existingAttemptId } }),
            client.get(`/api/assessment/status`, { params: { attempt_id: existingAttemptId } }),
          ])
          setAttemptId(existingAttemptId)
          setQuestions(questionsRes.data.questions)
          setEndTimeIso(statusRes.data.end_time)
          setAttemptStatus(statusRes.data.attempt_status)
          const answeredMap: Record<string, string> = {}
          statusRes.data.answered_question_ids.forEach((qid: string) => {
            answeredMap[qid] = answeredMap[qid] ?? '__answered__'
          })
          setAnswers(answeredMap)
        } else {
          const res = await client.post('/api/assessment/start')
          sessionStorage.setItem(ATTEMPT_STORAGE_KEY, res.data.attempt_id)
          setAttemptId(res.data.attempt_id)
          setQuestions(res.data.questions)
          const end = new Date(
            new Date(res.data.server_start_time).getTime() + res.data.duration_seconds * 1000,
          ).toISOString()
          setEndTimeIso(end)
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not start the assessment. Please contact support.'))
      } finally {
        setLoading(false)
      }
    }

    boot()
  }, [navigate])

  // --- Periodic server resync (authoritative timer + violation state) ---
  useEffect(() => {
    if (!attemptId || !isActive) return
    const interval = setInterval(() => {
      client
        .get('/api/assessment/status', { params: { attempt_id: attemptId } })
        .then((res) => {
          setEndTimeIso(res.data.end_time)
          setAttemptStatus(res.data.attempt_status)
          if (res.data.attempt_status !== 'IN_PROGRESS') {
            finalizeAndRedirect()
          }
        })
        .catch(() => {
          /* transient network errors are tolerated; local timer still runs */
        })
    }, 15000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, isActive])

  const finalizeAndRedirect = useCallback(() => {
    sessionStorage.removeItem(ATTEMPT_STORAGE_KEY)
    const candidateId = getCandidateId()
    navigate(candidateId ? `/result` : '/login')
  }, [navigate])

  const handleExpire = useCallback(() => {
    setAttemptStatus('COMPLETED')
    finalizeAndRedirect()
  }, [finalizeAndRedirect])

  const { formatted, secondsRemaining } = useCountdown(endTimeIso, handleExpire)

  // --- Violation monitoring ---
  const handleViolation = useCallback(
    (violationType: string) => {
      if (!attemptId) return
      client
        .post<ViolationOut>('/api/assessment/violation', { attempt_id: attemptId, violation_type: violationType })
        .then((res) => {
          setActiveViolation(res.data)
          if (res.data.action_taken === 'TERMINATED') {
            setAttemptStatus('DISQUALIFIED')
          }
        })
        .catch(() => {
          /* if the violation call itself fails, don't block the candidate further */
        })
    },
    [attemptId],
  )
  useViolationMonitor(isActive, handleViolation)

  const handleSelectAnswer = (questionId: string, option: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }))
    if (!attemptId) return
    client
      .post('/api/assessment/save-answer', { attempt_id: attemptId, question_id: questionId, selected_answer: option })
      .catch(() => {
        /* answer stays optimistically selected client-side; periodic resync + resubmission on next click will retry persistence */
      })
  }

  const handleSubmit = async () => {
    if (!attemptId) return
    setSubmitting(true)
    try {
      await client.post('/api/assessment/submit', { attempt_id: attemptId })
      finalizeAndRedirect()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit the assessment. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950 text-white">
        <p className="text-sm">Preparing your assessment...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
      </div>
    )
  }

  const current = questions[currentIndex]
  const answeredCount = Object.keys(answers).filter((k) => answers[k]).length
  const unansweredCount = questions.length - answeredCount

  return (
    <div ref={containerRef} className="flex min-h-screen flex-col bg-slate-100">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-navy-900 px-6 py-3 text-white">
        <div>
          <p className="text-sm font-bold">BIGWIGS WORKOS</p>
          <p className="text-xs text-slate-300">Online Assessment</p>
        </div>
        <div
          className={`rounded-lg px-4 py-1.5 text-sm font-mono font-bold ${
            secondsRemaining < 300 ? 'bg-red-600' : 'bg-white/10'
          }`}
        >
          {formatted}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-5 py-6 sm:flex-row">
        {/* Main question area */}
        <main className="flex-1 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {current && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <h2 className="mt-3 text-base font-semibold text-navy-900">{current.question}</h2>

              <div className="mt-5 space-y-3">
                {current.options.map((option) => {
                  const selected = answers[current.question_id] === option
                  return (
                    <button
                      key={option}
                      onClick={() => handleSelectAnswer(current.question_id, option)}
                      className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition ${
                        selected
                          ? 'border-brand-500 bg-brand-500/10 font-medium text-brand-700'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>

              <div className="mt-8 flex items-center justify-between">
                <button
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  disabled={currentIndex === 0}
                  className="rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  disabled={currentIndex === questions.length - 1}
                  className="rounded-full bg-navy-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </>
          )}
        </main>

        {/* Side navigation */}
        <aside className="w-full shrink-0 sm:w-64">
          <QuestionNav
            totalQuestions={questions.length}
            currentIndex={currentIndex}
            answeredQuestionIds={new Set(Object.keys(answers).filter((k) => answers[k]))}
            questionIds={questions.map((q) => q.question_id)}
            onJump={setCurrentIndex}
          />
        </aside>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center">
        <button
          onClick={() => setShowSubmitConfirm(true)}
          className="rounded-full bg-red-600 px-8 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
        >
          Submit Assessment
        </button>
      </footer>

      {/* Submit confirmation */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <h3 className="text-base font-bold text-navy-900">Submit Assessment?</h3>
            <p className="mt-2 text-sm text-slate-600">
              You have <strong>{unansweredCount}</strong> unanswered question
              {unansweredCount === 1 ? '' : 's'}. Once submitted, you cannot make further changes.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600"
              >
                Keep Reviewing
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 rounded-full bg-navy-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Violation modal */}
      {activeViolation && (
        <ViolationModal
          isTermination={activeViolation.action_taken === 'TERMINATED'}
          violationNumber={activeViolation.violation_number}
          maxViolations={MAX_VIOLATIONS}
          message={activeViolation.message}
          onAcknowledge={() => {
            if (activeViolation.action_taken === 'TERMINATED') {
              finalizeAndRedirect()
            } else {
              setActiveViolation(null)
            }
          }}
        />
      )}
    </div>
  )
}
