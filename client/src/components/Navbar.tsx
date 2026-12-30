import { LogIn } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { isLoggedIn } from '../lib/session'
import Brand from './Brand'

/** The HRM's app header: company logo, divider, WorkOS logo. */
export default function Navbar() {
  // Re-read on every navigation: signing in and out both change page.
  useLocation()
  return (
    <header className="app-header sticky top-0 z-40 flex shrink-0 items-center justify-between px-4 md:px-7">
      <Link to="/careers" className="app-brand-link" aria-label="Careers home">
        <Brand fullLogo />
      </Link>
      {!isLoggedIn() && (
        <Link to="/login" className="ui-btn ui-btn-secondary flex h-10 items-center gap-2 px-4 text-sm">
          <LogIn size={17} aria-hidden="true" />
          Candidate Login
        </Link>
      )}
    </header>
  )
}
