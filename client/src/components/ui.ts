// Copied from the HRM: shared/components/ui/Button.tsx and formStyles.ts.
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md'

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container active:bg-primary',
  secondary:
    'border border-border-base bg-surface-container-lowest text-on-surface shadow-sm hover:border-tertiary hover:bg-tertiary-fixed',
  danger: 'bg-danger-text text-on-primary hover:opacity-90',
  ghost: 'text-on-surface-variant hover:bg-tertiary-fixed hover:text-on-surface',
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
}

/** The one button look, also usable on links: <Link className={buttonClass()}>. */
export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md') =>
  `ui-btn ui-btn-${variant} ui-btn-${size} inline-flex items-center justify-center gap-1.5 rounded-control font-semibold transition duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${SIZE[size]} ${VARIANT[variant]}`

/** The one text-field look. Use `inputClass` for full-width form fields and `inputInlineClass` for filter bars. */
const fieldBase =
  'ui-field rounded-control border border-border-base bg-surface-container-lowest px-3 py-2 text-sm text-on-surface shadow-sm transition duration-150 placeholder:text-outline hover:border-outline-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container-low disabled:opacity-70 disabled:shadow-none'

export const inputClass = `w-full ${fieldBase}`
export const inputInlineClass = fieldBase
