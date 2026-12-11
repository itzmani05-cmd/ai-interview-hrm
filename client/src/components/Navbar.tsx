import { Briefcase } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
            <Briefcase size={18} />
          </span>
          <span className="text-lg font-bold tracking-tight text-navy-900">
            BIGWIGS <span className="font-medium text-brand-600">WORKOS</span>
          </span>
        </Link>
        <Link
          to="/apply"
          className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-500"
        >
          Apply Now
        </Link>
      </div>
    </header>
  )
}
