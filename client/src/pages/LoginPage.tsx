import {
  BookOpen,
  Brain,
  CalendarDays,
  FileText,
  Headphones,
  Info,
  Keyboard,
  LogIn,
  Mail,
  Monitor,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Brand from '../components/Brand'
import { ErrorNote } from '../components/kit'
import { inputClass } from '../components/ui'
import building from '../assets/loginBuilding.webp'
import { setSession } from '../lib/session'
import type { CandidateLoginResponse } from '../types'

const ROUNDS = [
  { icon: BookOpen, name: 'Basic English', text: 'Grammar and vocabulary' },
  { icon: Brain, name: 'Aptitude', text: 'Numbers and reasoning' },
  { icon: Monitor, name: 'Computer Knowledge', text: 'Basics and shortcuts' },
  { icon: Keyboard, name: 'Typewriting', text: 'Speed and accuracy' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [dob, setDob] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await client.post<CandidateLoginResponse>('/api/auth/login', { email, dob })
      if (!res.data.success || !res.data.session_token) {
        setError(res.data.message)
        return
      }
      setSession(res.data.session_token, res.data.candidate_id ?? '')
      navigate('/assessment/instructions')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Something went wrong. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page auth-screen is-tabbed is-login relative flex h-full flex-col">
      <header className="auth-header flex shrink-0 items-center justify-between gap-4">
        <Link to="/careers" aria-label="Careers home">
          <Brand fullLogo />
        </Link>
        <nav aria-label="Help" className="auth-help hidden items-center md:flex">
          <a href="https://www.bigwigstech.com" target="_blank" rel="noreferrer" className="auth-help-link">
            <Info aria-hidden="true" /> About Bigwigs
          </a>
          <a href="mailto:hr@mail.bigwigstech.com" className="auth-help-link is-primary">
            <Headphones aria-hidden="true" /> Contact HR
          </a>
        </nav>
      </header>

      <div className="auth-stage relative flex flex-1 flex-col justify-center">
        <div className="auth-scene" aria-hidden="true">
          <img src={building} alt="" width={476} height={695} decoding="async" />
        </div>
        <div className="auth-frame relative">
          <section className="auth-card relative flex w-full flex-col">
            <nav aria-label="Candidate access" className="auth-tabs grid grid-cols-2">
              <Link to="/login" aria-current="page" className="auth-tab flex items-center justify-center">
                <UserRound strokeWidth={1.9} className="shrink-0" aria-hidden="true" /> Candidate Login
              </Link>
              <Link to="/apply" className="auth-tab flex items-center justify-center">
                <FileText strokeWidth={1.9} className="shrink-0" aria-hidden="true" /> Apply for a Role
              </Link>
            </nav>
            <h1 className="auth-title text-center">Sign in to your assessment</h1>
            <p className="auth-subtitle text-center">
              Use the email and date of birth from your application
            </p>
            <div className="auth-body mx-auto w-full">
              <form onSubmit={handleLogin} className="auth-form flex flex-col">
                {error && <ErrorNote>{error}</ErrorNote>}
                <div>
                  <label htmlFor="email" className="ui-label">Registered Email ID</label>
                  <div className="relative mt-1.5">
                    <Mail size={18} aria-hidden="true" className="ui-field-icon pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2" />
                    <input id="email" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} pl-10`} />
                  </div>
                </div>
                <div>
                  <label htmlFor="dob" className="ui-label">Date of Birth</label>
                  <div className="relative mt-1.5">
                    <CalendarDays size={18} aria-hidden="true" className="ui-field-icon pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2" />
                    <input id="dob" type="date" autoComplete="bday" required value={dob} onChange={(e) => setDob(e.target.value)} className={`${inputClass} pl-10`} />
                  </div>
                </div>
                <button type="submit" disabled={loading} className="ui-btn-cta mt-1 flex w-full items-center justify-center gap-2 disabled:opacity-80">
                  <LogIn size={20} aria-hidden="true" />
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            </div>
          </section>

          <aside className="auth-welcome relative flex min-w-0 flex-col">
            <h2 className="auth-hero">
              Careers at{' '}
              <span className="block">
                BIGWIGS <span className="auth-keyword">WorkOS</span>
              </span>
            </h2>
            <p className="auth-tagline">One step at a time.</p>
            <ul className="auth-features grid w-full grid-cols-1 text-left sm:grid-cols-2">
              {ROUNDS.map(({ icon: Icon, name, text }) => (
                <li key={name} className="auth-feature flex items-start">
                  <Icon strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="auth-feature-name block">{name}</span>
                    <span className="auth-feature-text block">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
      <Footer />
    </div>
  )
}
