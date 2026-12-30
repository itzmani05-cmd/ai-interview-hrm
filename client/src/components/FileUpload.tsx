import { CheckCircle2, FileText, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx']
const MAX_SIZE_MB = 5

interface Props {
  file: File | null
  onChange: (file: File | null) => void
  error?: string
  labelledBy?: string
}

export default function FileUpload({ file, onChange, error, labelledBy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)

  const validateAndSet = (candidate: File | null) => {
    if (!candidate) {
      onChange(null)
      return
    }
    const ext = `.${candidate.name.split('.').pop()?.toLowerCase()}`
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setLocalError('Only PDF, DOC and DOCX files are accepted.')
      return
    }
    if (candidate.size > MAX_SIZE_MB * 1024 * 1024) {
      setLocalError(`File must be smaller than ${MAX_SIZE_MB}MB.`)
      return
    }
    setLocalError(null)
    onChange(candidate)

    // Simulated upload progress for UX feedback; the actual upload happens
    // on form submit as part of the multipart application request.
    setProgress(0)
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer)
          return 100
        }
        return p + 20
      })
    }, 60)
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          validateAndSet(e.dataTransfer.files[0] ?? null)
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-labelledby={labelledBy}
        aria-invalid={error || localError ? true : undefined}
        aria-describedby={error || localError ? 'resume-error' : undefined}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={`flex min-h-20 cursor-pointer items-center justify-center rounded-control border border-dashed px-4 py-3 transition ${
          dragOver ? 'border-accent bg-accent-tint' : error || localError ? 'border-danger-text bg-danger-bg' : 'border-accent-border bg-accent-tint-2 hover:border-accent'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => validateAndSet(e.target.files?.[0] ?? null)}
        />
        {!file ? (
          <>
            <UploadCloud className="mr-3 shrink-0 text-accent-text" size={26} aria-hidden="true" />
            <p className="min-w-0 text-sm font-semibold text-on-surface">
              Choose your resume or drop it here
              <span className="block text-xs font-normal text-ink-3">PDF, DOC or DOCX, up to {MAX_SIZE_MB} MB</span>
            </p>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileText className="shrink-0 text-accent-text" size={24} aria-hidden="true" />
              <p className="truncate text-sm font-semibold text-on-surface">
                {file.name}{' '}
                <span className="block text-xs font-normal text-ink-3">{(file.size / 1024).toFixed(0)} KB</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {progress >= 100 && <CheckCircle2 size={18} className="text-success-text" />}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  validateAndSet(null)
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="rounded-full p-1 text-outline hover:bg-surface-container hover:text-on-surface-variant"
                aria-label="Remove file"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
      {file && progress < 100 && (
        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-container">
          <div
            className="h-full rounded-[10px] bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      {(localError || error) && (
        <p id="resume-error" role="alert" className="mt-0.5 text-xs text-danger-text">{localError || error}</p>
      )}
    </div>
  )
}
