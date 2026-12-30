import { Check, CircleAlert, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import type { RoundStatus } from '../types'
import Footer from './Footer'
import Navbar from './Navbar'

// The HRM's page building blocks (DashCard, stat tiles, DialogHeader, FormAlert), sized for the portal.

export type Tone = 'info' | 'success' | 'warning' | 'danger'

const TONE: Record<Tone, string> = {
  info: 'bg-info-bg text-info-fg',
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  danger: 'bg-danger-bg text-danger-fg',
}

/** Header, page content and footer. `narrow` is for pages that hold a single card. */
export const PageShell = ({
  children,
  narrow = false,
  bar,
}: {
  children: ReactNode
  narrow?: boolean
  /** Sits between the content and the footer and stays in view. */
  bar?: ReactNode
}) => (
  <div className="app-panel flex min-h-full flex-col">
    <Navbar />
    <main
      className={`mx-auto flex w-full flex-1 flex-col gap-4 px-4 py-6 md:px-7 ${narrow ? 'max-w-2xl justify-center' : 'max-w-7xl'}`}
    >
      {children}
    </main>
    {bar}
    <Footer />
  </div>
)

export const PageHeader = ({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
}) => (
  <header className="flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0 max-w-4xl">
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
    </div>
    {action}
  </header>
)

const CARD = 'ui-card min-w-0 rounded-surface border border-border-base bg-surface-container-lowest'

/** White card: blue icon and title on the left, a note on the right, a rule below. */
export const Panel = ({
  icon: Icon,
  title,
  subtitle,
  meta,
  children,
  className = '',
}: {
  icon: LucideIcon
  title: string
  subtitle?: string
  meta?: ReactNode
  children: ReactNode
  className?: string
}) => (
  <section className={`${CARD} flex flex-col ${className}`}>
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border-row px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon size={20} className="shrink-0 text-accent-text" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="font-bold text-on-surface">{title}</h2>
          {subtitle && <p className="text-xs text-ink-3">{subtitle}</p>}
        </div>
      </div>
      {meta && <div className="text-xs text-ink-3">{meta}</div>}
    </header>
    <div className="flex flex-1 flex-col px-4 py-4 sm:px-5">{children}</div>
  </section>
)

export const IconBadge = ({ icon: Icon, tone = 'info' }: { icon: LucideIcon; tone?: Tone }) => (
  <span className={`flex size-11 shrink-0 items-center justify-center rounded-control ${TONE[tone]}`}>
    <Icon size={22} aria-hidden="true" />
  </span>
)

/** Summary tile: icon, small capital label, value and a note. */
export const Tile = ({
  icon,
  tone,
  label,
  value,
  note,
}: {
  icon: LucideIcon
  tone?: Tone
  label: string
  value: string
  note?: string
}) => (
  <div className={`${CARD} flex items-start gap-3.5 p-4`}>
    <IconBadge icon={icon} tone={tone} />
    <div className="min-w-0">
      <p className="text-xs font-medium tracking-[0.03em] text-ink-2 uppercase">{label}</p>
      <p className="font-bold break-words text-on-surface">{value}</p>
      {note && <p className="mt-0.5 text-xs text-ink-3">{note}</p>}
    </div>
  </div>
)

export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE[tone]}`}
  >
    {children}
  </span>
)

export const Skills = ({ skills }: { skills: string[] }) => (
  <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
    {skills.map((skill) => (
      <li key={skill} className="rounded-full bg-accent-tint px-2.5 py-0.5 text-xs font-medium text-accent-text">
        {skill}
      </li>
    ))}
  </ul>
)

/** Inline error banner. */
export const ErrorNote = ({ children }: { children: ReactNode }) => (
  <div
    role="alert"
    className="flex items-start gap-2 rounded-control border border-l-4 border-danger-text/25 border-l-danger-text bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger-text"
  >
    <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
    <span>{children}</span>
  </div>
)

/** The candidate's rounds in order: passed, open now, still to come. */
export const RoundSteps = ({ rounds, current }: { rounds: RoundStatus[]; current: string | null }) => (
  <ol className="flex flex-col gap-2">
    {rounds.map((round, index) => {
      const passed = round.status === 'PASSED'
      const open = round.round === current
      return (
        <li
          key={round.round}
          aria-current={open ? 'step' : undefined}
          className={`flex items-center gap-3 rounded-control border px-3 py-2.5 ${
            open ? 'border-accent bg-accent-tint' : 'border-border-row bg-subtle'
          }`}
        >
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              passed
                ? 'bg-success-bg text-success-fg'
                : open
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface-container-high text-ink-3'
            }`}
          >
            {passed ? <Check size={16} aria-hidden="true" /> : index + 1}
          </span>
          <span className="min-w-0 flex-1 text-sm font-semibold text-on-surface">{round.label}</span>
          <span className={`text-xs font-medium ${passed ? 'text-success-fg' : open ? 'text-accent-text' : 'text-ink-3'}`}>
            {passed ? 'Passed' : open ? 'Current' : 'Upcoming'}
          </span>
        </li>
      )
    })}
  </ol>
)

/**
 * Pop-up in the HRM's style. Rendered in place, not in a portal: only the children of a
 * full-screen element are visible, so a dialog on <body> would be hidden during the test.
 */
export const Dialog = ({
  icon,
  tone,
  title,
  subtitle,
  children,
  actions,
}: {
  icon: LucideIcon
  tone: Tone
  title: string
  subtitle?: string
  children: ReactNode
  actions: ReactNode
}) => {
  const titleId = useId()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="anim-fade absolute inset-0 bg-scrim/60" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="anim-pop relative w-full max-w-lg overflow-hidden rounded-surface border border-border-base bg-surface-container-lowest shadow-xl"
      >
        <div className="flex items-center gap-3 border-b border-border-row px-5 py-3.5">
          <IconBadge icon={icon} tone={tone} />
          <div className="min-w-0">
            <h2 id={titleId} className="font-bold text-on-surface">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-ink-3">{subtitle}</p>}
          </div>
        </div>
        <div className="px-5 py-4 text-sm text-ink-2">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border-row bg-subtle px-5 py-3">{actions}</div>
      </div>
    </div>
  )
}
