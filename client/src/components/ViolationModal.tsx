import { AlertTriangle, ShieldAlert } from 'lucide-react'
import { Dialog } from './kit'
import { buttonClass } from './ui'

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
    <Dialog
      icon={isTermination ? ShieldAlert : AlertTriangle}
      tone={isTermination ? 'danger' : 'warning'}
      title={isTermination ? 'Assessment terminated' : 'Warning: first violation'}
      subtitle={isTermination ? undefined : `Warning ${violationNumber} of ${maxViolations}`}
      actions={
        <button type="button" onClick={onAcknowledge} className={buttonClass(isTermination ? 'danger' : 'primary')}>
          {isTermination ? 'Close Assessment' : 'I Understand, Continue'}
        </button>
      }
    >
      <p>{message}</p>
    </Dialog>
  )
}
