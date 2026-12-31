export const LIVE_BADGE =
    'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[rgba(242,226,121,0.65)] bg-[#1c1023] px-2.5 py-0.5 font-sans text-[10px] font-bold uppercase leading-4 tracking-[0.18em] text-[#F2E279] shadow-[0_0_12px_rgba(242,226,121,0.4)] motion-safe:animate-glow'

/**
 * The glowing "Live" pill. The menu of every page uses it straight from here, so this file stays free of libraries; use
 * LiveBadge of ./festive to replace some of its classes.
 */
export default function Badge({ label = 'Live', className = LIVE_BADGE }) {
    return (
        <span className={className}>
            <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#F2E279] opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F2E279]" />
            </span>
            {label}
        </span>
    )
}
