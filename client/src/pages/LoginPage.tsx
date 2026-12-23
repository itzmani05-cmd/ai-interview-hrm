import { BookOpen, Brain, Headphones, Info, Keyboard, Monitor } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client, { getApiErrorMessage } from '../api/client'
import Footer from '../components/Footer'
import Brand from '../components/Brand'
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
    <div className="auth-page auth-screen is-login relative flex h-full flex-col">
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

      <div className="relative flex flex-1 flex-col justify-center">
        <div className="auth-scene" aria-hidden="true">
          <img src={building} alt="" width={476} height={695} decoding="async" />
        </div>
        <div className="auth-frame relative">
          <section className="auth-card relative flex w-full flex-col">
            <h1 className="auth-title text-center">Candidate Login</h1>
            <p className="auth-subtitle text-center">
              Enter your registered email and date of birth to access your assessment rounds.
            </p>
            <div className="auth-body mx-auto w-full">
              {error && (
                <p role="alert" className="mb-3 rounded-control bg-danger-bg p-3 text-center text-sm text-danger-text">
                  {error}
                </p>
              )}
              <form onSubmit={handleLogin} className="auth-form flex flex-col">
                <div>
                  <label htmlFor="email" className="ui-label">Registered Email ID</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`mt-1.5 ${inputClass}`} />
                </div>
                <div>
                  <label htmlFor="dob" className="ui-label">Date of Birth</label>
                  <input id="dob" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className={`mt-1.5 ${inputClass}`} />
                </div>
                <button type="submit" disabled={loading} className="ui-btn-cta ui-btn-arrow mt-1 flex w-full items-center justify-center gap-2 disabled:opacity-80">
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
              <p className="auth-small mt-4 text-center text-on-surface-variant">
                New here?{' '}
                <Link to="/apply" className="auth-link">
                  Apply for a role
                </Link>
              </p>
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
            <p className="auth-intro">Pass each round to move on to the next.</p>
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
