import { buttonClass } from '../components/ui'
import axios from 'axios'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Brand from '../components/Brand'
import QuestionNav from '../components/QuestionNav'
import ViolationModal from '../components/ViolationModal'
import { useCountdown } from '../hooks/useCountdown'
import { requestFullscreen, useViolationMonitor } from '../hooks/useViolationMonitor'
import { getCandidateId, isLoggedIn } from '../lib/session'
import TypingTest from '../components/TypingTest'
import type { QuestionOut, StartAssessmentOut, ViolationOut } from '../types'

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
  const [roundLabel, setRoundLabel] = useState('')
  const [typing, setTyping] = useState<{ id: string; passage: string } | null>(null)
  const [typedText, setTypedText] = useState('')
  const typedRef = useRef('')
  const submittingRef = useRef(false)
  const bootedRef = useRef(false)

  const isActive = attemptStatus === 'IN_PROGRESS' && !activeViolation

  // --- Boot: the server starts the next round, or resumes the one under way ---
  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }
    if (bootedRef.current) return
    bootedRef.current = true

    const boot = async () => {
      try {
        if (containerRef.current) await requestFullscreen(containerRef.current)
      } catch {
        // Fullscreen can be denied by the browser/user; proceed anyway, the
        // exit-fullscreen violation check simply won't have anything to detect.
      }

      try {
        const { data } = await client.post<StartAssessmentOut>('/api/assessment/start')
        setAttemptId(data.attempt_id)
        setRoundLabel(data.round_label)
        setQuestions(data.questions)
        setEndTimeIso(data.end_time)
        setAnswers(data.saved_answers)
        if (data.passage && data.passage_id) {
          setTyping({ id: data.passage_id, passage: data.passage })
          typedRef.current = data.saved_answers[data.passage_id] ?? ''
          setTypedText(typedRef.current)
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not start the assessment. Please contact support.'))
      } finally {
        setLoading(false)
      }
    }

    boot()
  }, [navigate])

  // Typed text is autosaved so a refresh or a dropped connection keeps it.
  useEffect(() => {
    if (!attemptId || !typing || !isActive) return
    let saved = typedRef.current
    const interval = setInterval(() => {
      const text = typedRef.current
      if (text === saved || submittingRef.current) return
      client
        .post('/api/assessment/save-answer', { attempt_id: attemptId, question_id: typing.id, selected_answer: text })
        .then(() => {
          saved = text
        })
        .catch(() => {
          /* retried on the next tick; the final text is also sent on submit */
        })
    }, 5000)
    return () => clearInterval(interval)
  }, [attemptId, typing, isActive])

  // --- Periodic server resync (authoritative timer + violation state) ---
  useEffect(() => {
    if (!attemptId || !isActive) return
    const interval = setInterval(() => {
      client
        .get('/api/assessment/status', { params: { attempt_id: attemptId } })
        .then((res) => {
          setEndTimeIso(res.data.end_time)
          setAttemptStatus(res.data.attempt_status)
          if (res.data.attempt_status !== 'IN_PROGRESS' && !submittingRef.current) {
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
    const candidateId = getCandidateId()
    navigate(candidateId ? `/result` : '/login')
  }, [navigate])

  const submitRound = useCallback(async () => {
    if (!attemptId || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      await client.post('/api/assessment/submit', {
        attempt_id: attemptId,
        typed_text: typing ? typedRef.current : null,
      })
      finalizeAndRedirect()
    } catch (err) {
      // 409: the server already closed this round, so just show the result.
      if (axios.isAxiosError(err) && err.response?.status === 409) finalizeAndRedirect()
      else setError(getApiErrorMessage(err, 'Could not submit the assessment. Please try again.'))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [attemptId, typing, finalizeAndRedirect])

  const handleExpire = useCallback(() => {
    void submitRound()
  }, [submitRound])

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

  if (loading) {
    return (
      <div className="app-panel flex min-h-full items-center justify-center text-on-surface">
        <p className="text-sm">Preparing your assessment...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app-panel flex min-h-full items-center justify-center p-6">
        <p className="rounded-lg bg-danger-bg p-4 text-sm text-danger-text">{error}</p>
      </div>
    )
  }

  const current = questions[currentIndex]
  const answeredCount = Object.keys(answers).filter((k) => answers[k]).length
  const unansweredCount = questions.length - answeredCount

  return (
    <div ref={containerRef} className="app-panel flex min-h-full flex-col">
      {/* Header */}
      <header className="app-header flex items-center justify-between border-b border-border-base bg-surface px-6 py-3">
        <div className="flex items-center gap-4">
          <Brand fullLogo />
          <p className="text-sm font-semibold text-on-surface-variant">{roundLabel} round</p>
        </div>
        <div
          className={`rounded-lg px-4 py-1.5 text-sm font-mono font-bold ${
            secondsRemaining < 300 ? 'bg-danger-bg text-danger-text' : 'bg-primary/10 text-primary'
          }`}
        >
          {formatted}
        </div>
      </header>

      {typing ? (
        <TypingTest
          passage={typing.passage}
          value={typedText}
          onChange={(text) => {
            typedRef.current = text
            setTypedText(text)
          }}
        />
      ) : (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-5 py-6 sm:flex-row">
        {/* Main question area */}
        <main className="flex-1 rounded-xl border border-border-base bg-surface-container-lowest p-6 shadow-sm">
          {current && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <h2 className="mt-3 text-base font-semibold text-on-surface">{current.question}</h2>

              <div className="mt-5 space-y-3">
                {current.options.map((option) => {
                  const selected = answers[current.question_id] === option
                  return (
                    <button
                      key={option}
                      onClick={() => handleSelectAnswer(current.question_id, option)}
                      className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition ${
                        selected
                          ? 'border-primary bg-primary/10 font-medium text-primary'
                          : 'border-border-base hover:border-border-base hover:bg-surface-container-low'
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
                  className="rounded-[10px] border border-border-base px-5 py-2 text-sm font-medium text-on-surface-variant disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  disabled={currentIndex === questions.length - 1}
                  className={`${buttonClass('primary')}`}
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
      )}

      {/* Footer */}
      <footer className="border-t border-border-base bg-surface-container-lowest px-6 py-4 text-center">
        <button
          onClick={() => setShowSubmitConfirm(true)}
          className={`${buttonClass('danger')}`}
        >
          Submit {roundLabel}
        </button>
      </footer>

      {/* Submit confirmation */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-surface bg-surface-container-lowest p-6 text-center shadow-2xl">
            <h3 className="text-base font-bold text-on-surface">Submit this round?</h3>
            <p className="mt-2 text-sm text-on-surface-variant">
              {typing ? (
                'Speed is measured over the full time unless you finish the passage.'
              ) : (
                <>
                  You have <strong>{unansweredCount}</strong> unanswered question{unansweredCount === 1 ? '' : 's'}.
                </>
              )}{' '}
              Once submitted, you cannot make further changes.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 rounded-[10px] border border-border-base px-4 py-2 text-sm font-medium text-on-surface-variant"
              >
                Keep Reviewing
              </button>
              <button
                onClick={() => void submitRound()}
                disabled={submitting}
                className={`${buttonClass('primary')} flex-1`}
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
