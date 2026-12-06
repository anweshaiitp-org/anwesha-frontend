import { PASS_COPY, describeDays, passName } from '../../lib/fest'
import { GlassCard, Price } from '../Fest/festive'
import { cx } from '../Fest/ui'
import { DayChips, DayCoverageList, validDaysOf } from './DayCoverage'

const FULL_FEST = 'THREE_DAY'

export function TierMiniCard({ pass, index = 0 }) {
    const validDays = validDaysOf(pass)
    return (
        <li
            className="flex flex-col gap-2 rounded-xl border border-[rgba(231,193,101,0.25)] bg-[#241530] p-4 motion-safe:animate-rise-in"
            style={{ animationDelay: `${150 + index * 90}ms` }}
        >
            <p className="font-semibold text-[#f3ecf7]">{passName(pass.tier, pass.label)}</p>
            <Price amount={pass.price} className="text-3xl" />
            <p className="text-xs text-[#c3b5cd]">{describeDays(validDays)}</p>
            <DayChips validDays={validDays} className="mt-auto" />
        </li>
    )
}

export default function TierCard({ pass, days, index = 0 }) {
    const validDays = validDaysOf(pass)
    const fullFest = pass.tier === FULL_FEST
    return (
        <GlassCard
            as="li"
            className={cx(
                'flex h-full flex-col gap-5 p-6 motion-safe:animate-rise-in motion-safe:transition motion-safe:duration-300 motion-safe:hover:-translate-y-1 hover:border-[rgba(242,226,121,0.55)] hover:shadow-[0_24px_50px_rgba(0,0,0,0.5),0_0_30px_rgba(242,226,121,0.12)]',
                fullFest && 'border-[rgba(242,226,121,0.5)]'
            )}
            style={{ animationDelay: `${index * 90}ms` }}
        >
            {fullFest && (
                <span className="absolute -top-3 right-5 rounded-full bg-[linear-gradient(90deg,#F2E279,#d4af4e)] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1c1023] shadow-[0_6px_16px_rgba(212,175,78,0.35)]">
                    Full fest
                </span>
            )}
            <div>
                <p className="font-display text-2xl text-[#f7f0fa]">{passName(pass.tier, pass.label)}</p>
                <p className="mt-1 text-sm text-[#e7c165]">{describeDays(validDays)}</p>
            </div>
            <Price amount={pass.price} className="text-4xl sm:text-5xl" />
            <DayCoverageList validDays={validDays} days={days} />
            {PASS_COPY[pass.tier]?.blurb && <p className="mt-auto text-sm leading-relaxed text-[#b9a9c6]">{PASS_COPY[pass.tier].blurb}</p>}
        </GlassCard>
    )
}
