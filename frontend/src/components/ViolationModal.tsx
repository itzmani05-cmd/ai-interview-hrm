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
      <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isTermination ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
          }`}
        >
          {isTermination ? <ShieldAlert size={28} /> : <AlertTriangle size={28} />}
        </div>
        <h2 className="mt-4 text-lg font-bold text-navy-900">
          {isTermination ? 'ASSESSMENT TERMINATED' : `WARNING – FIRST VIOLATION`}
        </h2>
        {!isTermination && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-amber-600">
            Warning {violationNumber} of {maxViolations}
          </p>
        )}
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{message}</p>
        <button
          onClick={onAcknowledge}
          className={`mt-6 w-full rounded-full px-5 py-2.5 text-sm font-semibold text-white transition ${
            isTermination ? 'bg-red-600 hover:bg-red-700' : 'bg-navy-900 hover:bg-navy-800'
          }`}
        >
          {isTermination ? 'Close Assessment' : 'I Understand, Continue'}
        </button>
      </div>
    </div>
  )
}
