import { Link } from 'react-router-dom'
import Brand from './Brand'

/** The HRM's app header: company logo, divider, WorkOS logo. */
export default function Navbar() {
  return (
    <header className="app-header sticky top-0 z-40 flex shrink-0 items-center justify-between px-4 md:px-7">
      <Link to="/careers" className="app-brand-link" aria-label="Careers home">
        <Brand fullLogo />
      </Link>
      <Link to="/login" className="app-footer-link text-sm">
        Candidate Login
      </Link>
    </header>
  )
}
