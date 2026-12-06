import { bedScarcity } from '../../lib/useFestCatalog'
import { formatINR } from '../../lib/fest'
import { Eyebrow, cx } from './ui'

export function LiveBadge({ label = 'Live', className }) {
    return (
        <span
            className={cx(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[rgba(242,226,121,0.65)] bg-[#1c1023] px-2.5 py-0.5 font-sans text-[10px] font-bold uppercase leading-4 tracking-[0.18em] text-[#F2E279] shadow-[0_0_12px_rgba(242,226,121,0.4)] motion-safe:animate-glow',
                className
            )}
        >
            <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#F2E279] opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F2E279]" />
            </span>
            {label}
        </span>
    )
}

export function GoldText({ as: Tag = 'span', className, children }) {
    return (
        <Tag className={cx('bg-[linear-gradient(180deg,#F8EFA6_0%,#F2E279_35%,#e7c165_65%,#d4af4e_100%)] bg-clip-text text-transparent', className)}>
            {children}
        </Tag>
    )
}

export function Price({ amount, className, suffix }) {
    return (
        <span className="inline-flex items-baseline gap-1.5">
            <GoldText className={cx('font-display tabular-nums leading-none', className)}>{formatINR(amount)}</GoldText>
            {suffix && <span className="text-xs font-medium text-[#c3b5cd]">{suffix}</span>}
        </span>
    )
}

export function GlassCard({ as: Tag = 'div', className, children, ...props }) {
    return (
        <Tag
            className={cx(
                'relative isolate rounded-2xl border border-[rgba(231,193,101,0.22)] bg-[linear-gradient(160deg,rgba(36,21,48,0.92),rgba(18,10,23,0.92))] shadow-[0_18px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(242,226,121,0.12)] backdrop-blur-md',
                className
            )}
            {...props}
        >
            {children}
        </Tag>
    )
}

export function Skeleton({ className }) {
    return <span aria-hidden="true" className={cx('block rounded-xl bg-white/[0.07] motion-safe:animate-pulse', className)} />
}

const SCARCITY_TONES = {
    soldout: 'bg-red-500/15 text-red-200 ring-red-400/40',
    low: 'bg-amber-500/15 text-amber-200 ring-amber-400/40',
    ok: 'bg-emerald-500/10 text-emerald-200 ring-emerald-400/30',
}

export function ScarcityChip({ left, className }) {
    const scarcity = bedScarcity(left)
    return (
        <span
            className={cx(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
                SCARCITY_TONES[scarcity.tone],
                className
            )}
        >
            {scarcity.tone === 'low' && <span className="h-1.5 w-1.5 rounded-full bg-amber-300 motion-safe:animate-pulse" aria-hidden="true" />}
            {scarcity.label}
        </span>
    )
}

export function SectionIntro({ id, eyebrow, title, description, align = 'left', action }) {
    const centered = align === 'center'
    return (
        <div
            className={cx(
                'mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
                centered && 'items-center text-center sm:flex-col sm:items-center'
            )}
        >
            <div className={cx('flex flex-col gap-3', centered && 'items-center')}>
                {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                <h2 id={id} className="font-display text-3xl text-[#f7f0fa] sm:text-4xl">
                    {title}
                </h2>
                {description && <p className="max-w-2xl text-sm leading-relaxed text-[#c3b5cd] sm:text-base">{description}</p>}
            </div>
            {action}
        </div>
    )
}

const SPARKLES = [
    { top: '12%', left: '8%', size: 10, delay: '0s' },
    { top: '22%', left: '88%', size: 14, delay: '0.8s' },
    { top: '68%', left: '14%', size: 8, delay: '1.4s' },
    { top: '78%', left: '80%', size: 11, delay: '0.4s' },
]

export function Sparkles({ className }) {
    return (
        <span className={cx('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)} aria-hidden="true">
            {SPARKLES.map((sparkle) => (
                <svg
                    key={`${sparkle.top}-${sparkle.left}`}
                    viewBox="0 0 24 24"
                    width={sparkle.size}
                    height={sparkle.size}
                    className="absolute text-[#F2E279] opacity-60 motion-safe:animate-twinkle"
                    style={{ top: sparkle.top, left: sparkle.left, animationDelay: sparkle.delay }}
                >
                    <path fill="currentColor" d="M12 0c.6 5.6 3.4 9.4 12 12-8.6 2.6-11.4 6.4-12 12-.6-5.6-3.4-9.4-12-12 8.6-2.6 11.4-6.4 12-12z" />
                </svg>
            ))}
        </span>
    )
}
