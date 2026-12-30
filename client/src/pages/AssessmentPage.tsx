import { buttonClass } from '../components/ui'
import axios from 'axios'
import { ChevronLeft, ChevronRight, Clock, Send } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Brand from '../components/Brand'
import { Dialog, ErrorNote } from '../components/kit'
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
      <div className="app-panel flex min-h-full items-center justify-center text-ink-3">
        <p role="status" className="text-sm">Preparing your assessment...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app-panel flex min-h-full items-center justify-center p-6">
        <ErrorNote>{error}</ErrorNote>
      </div>
    )
  }

  const current = questions[currentIndex]
  const answeredCount = Object.keys(answers).filter((k) => answers[k]).length
  const unansweredCount = questions.length - answeredCount

  return (
    <div className="app-panel flex min-h-full flex-col">
      {/* Header: stays in view so the timer is always visible */}
      <header className="app-header sticky top-0 flex items-center justify-between gap-3 px-4 md:px-7">
        <Brand fullLogo />
        <p className="hidden min-w-0 flex-1 truncate text-sm font-semibold text-on-surface sm:block">
          {roundLabel} Round
        </p>
        <div
          role="timer"
          aria-label="Time left"
          className={`flex h-10 items-center gap-2 rounded-control px-4 text-base font-bold tabular-nums ${
            secondsRemaining < 300 ? 'bg-danger-bg text-danger-fg' : 'bg-accent-tint text-accent-text'
          }`}
        >
          <Clock size={18} aria-hidden="true" />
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
        <div className="mx-auto grid w-full max-w-7xl flex-1 content-start gap-4 px-4 py-5 md:px-7 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Main question area */}
          <main className="ui-card flex min-w-0 flex-col rounded-surface border border-border-base bg-surface-container-lowest">
            {current && (
              <>
                <div className="border-b border-border-row px-5 py-4">
                  <p className="text-xs font-semibold tracking-[0.03em] text-accent-text uppercase">
                    Question {currentIndex + 1} of {questions.length}
                  </p>
                  <h2 id="question" className="mt-1.5 whitespace-pre-line text-on-surface">
                    {current.question}
                  </h2>
                </div>

                <div role="radiogroup" aria-labelledby="question" className="flex-1 space-y-3 px-5 py-4">
                  {current.options.map((option) => {
                    const selected = answers[current.question_id] === option
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleSelectAnswer(current.question_id, option)}
                        className={`flex w-full items-center gap-3 rounded-control border px-4 py-3 text-left text-sm font-medium text-on-surface ${
                          selected ? 'border-accent bg-accent-tint' : 'border-border-base hover:border-accent-border hover:bg-hover'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-5 shrink-0 rounded-full bg-surface-container-lowest ${
                            selected ? 'border-[6px] border-accent' : 'border-2 border-outline'
                          }`}
                        />
                        <span className="min-w-0 break-words">{option}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border-row px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    disabled={currentIndex === 0}
                    className={buttonClass('secondary')}
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    disabled={currentIndex === questions.length - 1}
                    className={buttonClass('primary')}
                  >
                    Next
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </main>

          {/* Side navigation */}
          <aside className="min-w-0">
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

      {/* Submit bar */}
      <footer className="sticky bottom-0 border-t border-border-base bg-surface-container-lowest">
        <div
          className={`mx-auto flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-7 ${typing ? 'max-w-5xl' : 'max-w-7xl'}`}
        >
          <p className="text-xs text-ink-3">Your answers are saved as you go.</p>
          <button type="button" onClick={() => setShowSubmitConfirm(true)} className={buttonClass('primary')}>
            <Send size={16} aria-hidden="true" />
            Submit {roundLabel}
          </button>
        </div>
      </footer>

      {/* Submit confirmation */}
      {showSubmitConfirm && (
        <Dialog
          icon={Send}
          tone="info"
          title="Submit this round?"
          subtitle={`${roundLabel} Round`}
          actions={
            <>
              <button type="button" onClick={() => setShowSubmitConfirm(false)} className={buttonClass('secondary')}>
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={() => void submitRound()}
                disabled={submitting}
                className={buttonClass('primary')}
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </>
          }
        >
          <p>
            {typing ? (
              'Speed is measured over the full time unless you finish the passage.'
            ) : (
              <>
                You have <strong>{unansweredCount}</strong> unanswered question{unansweredCount === 1 ? '' : 's'}.
              </>
            )}{' '}
            Once submitted, you cannot make further changes.
          </p>
        </Dialog>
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
              // Back to full screen first, so the monitor resumes with something to watch.
              void requestFullscreen().then(() => setActiveViolation(null))
            }
          }}
        />
      )}
    </div>
  )
}
