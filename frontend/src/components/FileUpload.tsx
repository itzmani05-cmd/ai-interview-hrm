import { CheckCircle2, FileText, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx']
const MAX_SIZE_MB = 5

interface Props {
  file: File | null
  onChange: (file: File | null) => void
  error?: string
}

export default function FileUpload({ file, onChange, error }: Props) {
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
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragOver ? 'border-brand-500 bg-brand-500/5' : 'border-slate-300 bg-slate-50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="hidden"
          onChange={(e) => validateAndSet(e.target.files?.[0] ?? null)}
        />
        {!file ? (
          <>
            <UploadCloud className="mb-2 text-slate-400" size={28} />
            <p className="text-sm font-medium text-slate-700">
              Click to upload or drag and drop your resume
            </p>
            <p className="mt-1 text-xs text-slate-500">PDF, DOC or DOCX &middot; Max {MAX_SIZE_MB}MB</p>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileText className="shrink-0 text-brand-600" size={20} />
              <div className="overflow-hidden text-left">
                <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {progress >= 100 && <CheckCircle2 size={18} className="text-green-500" />}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  validateAndSet(null)
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Remove file"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
      {file && progress < 100 && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-brand-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      {(localError || error) && (
        <p className="mt-2 text-sm font-medium text-red-600">{localError || error}</p>
      )}
    </div>
  )
}
