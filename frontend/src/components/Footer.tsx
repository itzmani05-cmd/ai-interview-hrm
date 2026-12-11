export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-lg font-bold text-white">
              BIGWIGS <span className="font-medium text-brand-400">WORKOS</span>
            </p>
            <p className="mt-2 max-w-sm text-sm text-slate-400">
              BIGWIGS TECHNOLOGIES PRIVATE LIMITED &mdash; an AI-powered recruitment and
              online assessment platform.
            </p>
          </div>
          <div className="text-sm text-slate-400">
            <p className="font-semibold text-slate-200">Candidate Support</p>
            <p className="mt-2">All recruitment communication is sent to your registered email.</p>
          </div>
        </div>
        <p className="mt-8 border-t border-white/10 pt-6 text-xs text-slate-500">
          &copy; {new Date().getFullYear()} BIGWIGS TECHNOLOGIES PRIVATE LIMITED. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
