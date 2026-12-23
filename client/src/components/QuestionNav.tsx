interface Props {
  totalQuestions: number
  currentIndex: number
  answeredQuestionIds: Set<string>
  questionIds: string[]
  onJump: (index: number) => void
}

export default function QuestionNav({
  totalQuestions,
  currentIndex,
  answeredQuestionIds,
  questionIds,
  onJump,
}: Props) {
  const answeredCount = answeredQuestionIds.size

  return (
    <div className="rounded-xl border border-border-base bg-surface-container-lowest p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-on-surface-variant">
        <span>Progress</span>
        <span>
          {answeredCount}/{totalQuestions} answered
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {questionIds.map((qid, idx) => {
          const isAnswered = answeredQuestionIds.has(qid)
          const isCurrent = idx === currentIndex
          return (
            <button
              key={qid}
              onClick={() => onJump(idx)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-semibold transition ${
                isCurrent
                  ? 'bg-primary text-white ring-2 ring-primary ring-offset-2'
                  : isAnswered
                    ? 'bg-primary/15 text-primary'
                    : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>
      <div className="mt-4 space-y-1.5 text-xs text-on-surface-variant">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-primary/15" /> Answered
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-surface-container" /> Unanswered
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-primary" /> Current
        </div>
      </div>
    </div>
  )
}
