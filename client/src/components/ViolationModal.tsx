import { AlertTriangle, ShieldAlert } from 'lucide-react'

interface Props {
  isTermination: boolean
  violationNumber: number
  maxViolations: number
  message: string
  onAcknowledge: () => void
}

export default function ViolationModal({
  isTermination,
  violationNumber,
  maxViolations,
  message,
  onAcknowledge,
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-surface bg-surface-container-lowest p-7 text-center shadow-2xl">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isTermination ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'
          }`}
        >
          {isTermination ? <ShieldAlert size={28} /> : <AlertTriangle size={28} />}
        </div>
        <h2 className="mt-4 text-lg font-bold text-on-surface">
          {isTermination ? 'ASSESSMENT TERMINATED' : `WARNING – FIRST VIOLATION`}
        </h2>
        {!isTermination && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-warning-text">
            Warning {violationNumber} of {maxViolations}
          </p>
        )}
        <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{message}</p>
        <button
          onClick={onAcknowledge}
          className={`mt-6 w-full rounded-[10px] px-5 py-2.5 text-sm font-semibold text-white transition ${
            isTermination ? 'bg-danger-text hover:opacity-90' : 'bg-primary hover:bg-primary-container'
          }`}
        >
          {isTermination ? 'Close Assessment' : 'I Understand, Continue'}
        </button>
      </div>
    </div>
  )
}
