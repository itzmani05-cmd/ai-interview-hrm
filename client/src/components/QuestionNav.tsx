import { LayoutGrid } from 'lucide-react'
import { Panel } from './kit'

interface Props {
  totalQuestions: number
  currentIndex: number
  answeredQuestionIds: Set<string>
  questionIds: string[]
  onJump: (index: number) => void
}

const LEGEND = [
  { label: 'Current', swatch: 'bg-accent' },
  { label: 'Answered', swatch: 'bg-success-bg border border-success-dot' },
  { label: 'Unanswered', swatch: 'bg-subtle border border-border-base' },
]

export default function QuestionNav({
  totalQuestions,
  currentIndex,
  answeredQuestionIds,
  questionIds,
  onJump,
}: Props) {
  const answeredCount = answeredQuestionIds.size

  return (
    <Panel icon={LayoutGrid} title="Questions" meta={`${answeredCount}/${totalQuestions} answered`}>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
        <div
          className="h-full rounded-full bg-accent transition-[width]"
          style={{ width: `${totalQuestions ? (answeredCount / totalQuestions) * 100 : 0}%` }}
        />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
        {questionIds.map((qid, idx) => {
          const isAnswered = answeredQuestionIds.has(qid)
          const isCurrent = idx === currentIndex
          return (
            <button
              key={qid}
              type="button"
              onClick={() => onJump(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Question ${idx + 1}, ${isAnswered ? 'answered' : 'unanswered'}`}
              className={`flex h-10 items-center justify-center rounded-control border text-xs font-semibold tabular-nums ${
                isCurrent
                  ? 'border-accent bg-accent text-on-accent'
                  : isAnswered
                    ? 'border-success-dot bg-success-bg text-success-fg'
                    : 'border-border-base bg-subtle text-ink-2 hover:border-accent-border'
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-3">
        {LEGEND.map(({ label, swatch }) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`size-3.5 rounded ${swatch}`} aria-hidden="true" /> {label}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
