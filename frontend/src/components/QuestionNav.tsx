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
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500">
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
                  ? 'bg-navy-900 text-white ring-2 ring-navy-900 ring-offset-2'
                  : isAnswered
                    ? 'bg-brand-500/15 text-brand-700'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>
      <div className="mt-4 space-y-1.5 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-brand-500/15" /> Answered
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-slate-100" /> Unanswered
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-navy-900" /> Current
        </div>
      </div>
    </div>
  )
}
