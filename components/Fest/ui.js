import Link from 'next/link'
import { twMerge } from 'tailwind-merge'

export const cx = (...classes) => twMerge(classes.filter(Boolean).join(' '))

const BUTTON_BASE =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165] focus-visible:ring-offset-2 focus-visible:ring-offset-[#120a17] disabled:cursor-not-allowed disabled:opacity-50'

const BUTTON_VARIANTS = {
    primary: 'bg-[#e7c165] text-[#1c1023] shadow-[0_8px_24px_rgba(212,175,78,0.2)] hover:brightness-110',
    secondary: 'border border-[rgba(212,175,78,0.4)] text-[#e7c165] hover:bg-[rgba(212,175,78,0.08)]',
    ghost: 'text-[#c3b5cd] hover:bg-white/5 hover:text-[#f3ecf7]',
    danger: 'border border-red-400/40 text-red-300 hover:bg-red-500/10',
}

const BUTTON_SIZES = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
}

export const buttonClass = (variant = 'primary', size = 'md', className = '') =>
    cx(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)

export function Spinner({ className = 'h-4 w-4' }) {
    return (
        <span
            className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', className)}
            aria-hidden="true"
        />
    )
}

export function Button({ variant = 'primary', size = 'md', loading = false, loadingLabel, className, children, type = 'button', disabled, ...props }) {
    return (
        <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
            {loading && <Spinner />}
            {loading && loadingLabel ? loadingLabel : children}
        </button>
    )
}

export function ButtonLink({ href, variant = 'primary', size = 'md', className, children, ...props }) {
    return (
        <Link href={href} className={buttonClass(variant, size, className)} {...props}>
            {children}
        </Link>
    )
}

const BADGE_TONES = {
    neutral: 'bg-white/10 text-[#e9ddf0] ring-white/15',
    success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
    warning: 'bg-amber-500/15 text-amber-300 ring-amber-400/30',
    danger: 'bg-red-500/15 text-red-300 ring-red-400/30',
    info: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
    muted: 'bg-white/5 text-[#9c8aa8] ring-white/10',
    gold: 'bg-[rgba(212,175,78,0.12)] text-[#e7c165] ring-[rgba(212,175,78,0.35)]',
}

export function Badge({ tone = 'neutral', className, children }) {
    return (
        <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', BADGE_TONES[tone] || BADGE_TONES.neutral, className)}>
            {children}
        </span>
    )
}

const ALERT_TONES = {
    info: 'border-sky-400/30 bg-sky-500/10 text-sky-100',
    success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
    warning: 'border-amber-400/30 bg-amber-500/10 text-amber-100',
    danger: 'border-red-400/30 bg-red-500/10 text-red-100',
    gold: 'border-[rgba(212,175,78,0.3)] bg-[rgba(212,175,78,0.08)] text-[#f3ecf7]',
}

export function Alert({ tone = 'info', title, children, action, className }) {
    const role = tone === 'danger' || tone === 'warning' ? 'alert' : 'status'
    return (
        <div role={role} className={cx('flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between', ALERT_TONES[tone], className)}>
            <div className="min-w-0 space-y-1">
                {title && <p className="font-semibold">{title}</p>}
                {children && <div className="leading-relaxed opacity-90">{children}</div>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    )
}

export function Panel({ as: Tag = 'section', className, children, ...props }) {
    return (
        <Tag className={cx('rounded-2xl border border-[rgba(212,175,78,0.2)] bg-[color:var(--panel,#1c1023)] p-5 shadow-[0_20px_40px_rgba(0,0,0,0.4)] sm:p-6', className)} {...props}>
            {children}
        </Tag>
    )
}

export function PageShell({ width = 'max-w-5xl', children }) {
    return (
        <div className="min-h-screen bg-[#120a17] px-4 pb-20 pt-28 font-sans text-[#f3ecf7] sm:px-6">
            <div className={cx('mx-auto w-full', width)}>{children}</div>
        </div>
    )
}

export function Eyebrow({ children }) {
    return (
        <span className="inline-block rounded-full border border-[rgba(212,175,78,0.3)] bg-[rgba(212,175,78,0.1)] px-4 py-1 text-[11px] font-bold uppercase tracking-[0.15em] text-[#e7c165]">
            {children}
        </span>
    )
}

export function SectionHeading({ title, description, action, id }) {
    return (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h2 id={id} className="text-lg font-bold text-[#f3ecf7] sm:text-xl">{title}</h2>
                {description && <p className="mt-1 text-sm text-[#c3b5cd]">{description}</p>}
            </div>
            {action}
        </div>
    )
}

export function Field({ id, label, required, hint, error, children, className }) {
    return (
        <div className={cx('flex min-w-0 flex-col gap-1.5', className)}>
            <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">
                {label}
                {required && <span className="text-red-400" aria-hidden="true"> *</span>}
            </label>
            {children}
            {error ? (
                <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-300">{error}</p>
            ) : hint ? (
                <p id={`${id}-hint`} className="text-xs text-[#9c8aa8]">{hint}</p>
            ) : null}
        </div>
    )
}

export const inputClass = (invalid, className) =>
    cx(
        'w-full rounded-xl border bg-[#241530] px-4 py-3 text-sm text-[#f3ecf7] outline-none transition [color-scheme:dark] placeholder:text-[#8d7c98] focus:border-[#e7c165] focus:ring-2 focus:ring-[rgba(231,193,101,0.25)] disabled:cursor-not-allowed disabled:opacity-60',
        invalid ? 'border-red-400/70' : 'border-[rgba(212,175,78,0.25)]',
        className
    )

const describedBy = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined)

export function Input({ id, invalid, hint, error, className, ...props }) {
    return (
        <input
            id={id}
            className={inputClass(invalid || Boolean(error), className)}
            aria-invalid={invalid || Boolean(error) || undefined}
            aria-describedby={describedBy(id, hint, error)}
            {...props}
        />
    )
}

export function Select({ id, invalid, hint, error, className, children, ...props }) {
    return (
        <select
            id={id}
            className={inputClass(invalid || Boolean(error), className)}
            aria-invalid={invalid || Boolean(error) || undefined}
            aria-describedby={describedBy(id, hint, error)}
            {...props}
        >
            {children}
        </select>
    )
}

export function EmptyState({ title, description, action }) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[rgba(212,175,78,0.25)] px-6 py-10 text-center">
            <p className="text-base font-semibold text-[#f3ecf7]">{title}</p>
            {description && <p className="max-w-md text-sm text-[#c3b5cd]">{description}</p>}
            {action}
        </div>
    )
}

export function LoadingBlock({ label = 'Loading…' }) {
    return (
        <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[#c3b5cd]">
            <Spinner className="h-8 w-8 text-[#e7c165]" />
            <span>{label}</span>
        </div>
    )
}

export function ErrorBlock({ title = 'Something went wrong', message, onRetry, action }) {
    return (
        <Panel className="text-center">
            <p className="text-lg font-bold text-red-200">{title}</p>
            {message && <p className="mx-auto mt-2 max-w-lg text-sm text-[#c3b5cd]">{message}</p>}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
                {onRetry && (
                    <Button variant="secondary" onClick={onRetry}>
                        Try again
                    </Button>
                )}
                {action}
            </div>
        </Panel>
    )
}

export function Checkbox({ id, checked, onChange, label, description, disabled }) {
    return (
        <label htmlFor={id} className={cx('flex items-start gap-3', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
            <input
                id={id}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[rgba(212,175,78,0.5)] accent-[#e7c165]"
            />
            <span className="min-w-0">
                <span className="block text-sm text-[#f3ecf7]">{label}</span>
                {description && <span className="block text-xs text-[#9c8aa8]">{description}</span>}
            </span>
        </label>
    )
}
