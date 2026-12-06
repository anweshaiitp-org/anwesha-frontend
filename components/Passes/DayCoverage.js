import { Check, Minus } from 'lucide-react'
import { FEST_DAY_NUMBERS, PASS_VALID_DAYS, formatDayDate, passName } from '../../lib/fest'
import { cx } from '../Fest/ui'

export const findDay = (days, day) => (days || []).find((entry) => Number(entry.day) === Number(day)) || null

export const validDaysOf = (pass) => (pass?.valid_days?.length ? pass.valid_days : PASS_VALID_DAYS[pass?.tier] || []).map(Number)

export const shortPassName = (tier, label) => passName(tier, label).replace(/\s*pass$/i, '')

export function DayCoverageList({ validDays, days, className }) {
    return (
        <ul className={cx('space-y-2', className)} aria-label="Days covered">
            {FEST_DAY_NUMBERS.map((day) => {
                const included = validDays.includes(day)
                const info = findDay(days, day)
                const date = formatDayDate(info?.opens_at)
                return (
                    <li key={day} className="flex items-start gap-2 text-sm">
                        <span
                            className={cx(
                                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                                included ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/5 text-[#9c8aa8]'
                            )}
                            aria-hidden="true"
                        >
                            {included ? <Check size={12} strokeWidth={3} /> : <Minus size={12} />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                            <span className={included ? 'text-[#f3ecf7]' : 'text-[#9c8aa8] line-through'}>
                                Day {day}
                                {info?.label ? ` · ${info.label}` : ''}
                            </span>
                            {date && <span className="text-xs text-[#a998b5]">{date}</span>}
                            <span className="sr-only">{included ? 'included' : 'not included'}</span>
                        </span>
                    </li>
                )
            })}
        </ul>
    )
}

export function DayChips({ validDays, className }) {
    return (
        <ul className={cx('flex flex-wrap gap-1.5', className)} aria-label="Days covered">
            {[...validDays]
                .sort((a, b) => a - b)
                .map((day) => (
                    <li
                        key={day}
                        className="rounded-full bg-[rgba(212,175,78,0.14)] px-2 py-0.5 text-[11px] font-semibold text-[#F2E279] ring-1 ring-inset ring-[rgba(212,175,78,0.35)]"
                    >
                        Day {day}
                    </li>
                ))}
        </ul>
    )
}
