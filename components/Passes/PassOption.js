import { Check, Minus } from 'lucide-react'
import { PASS_COPY, describeDays, formatINR } from '../../lib/fest'
import { cx } from '../Fest/ui'

const FEST_DAYS = [1, 2, 3]

export default function PassOption({ pass, days, name, selected, disabled, onSelect }) {
    const copy = PASS_COPY[pass.tier] || {}
    const covered = (pass.valid_days || []).map(Number)
    const inputId = `pass-${pass.tier}`

    return (
        <label
            htmlFor={inputId}
            className={cx(
                'relative flex h-full flex-col gap-4 rounded-2xl border p-5 transition focus-within:ring-2 focus-within:ring-[#e7c165]',
                selected ? 'border-[#e7c165] bg-[rgba(212,175,78,0.1)] shadow-[0_0_0_1px_#e7c165]' : 'border-[rgba(212,175,78,0.2)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.55)]'
            )}
        >
            <input
                id={inputId}
                type="radio"
                name={name}
                value={pass.tier}
                checked={selected}
                disabled={disabled}
                onChange={() => onSelect(pass.tier)}
                className="sr-only"
            />
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-lg font-bold text-[#f3ecf7]">{copy.name || pass.label}</p>
                    <p className="text-sm text-[#e7c165]">{describeDays(covered)}</p>
                </div>
                <span
                    className={cx(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                        selected ? 'border-[#e7c165] bg-[#e7c165] text-[#1c1023]' : 'border-[rgba(212,175,78,0.4)]'
                    )}
                    aria-hidden="true"
                >
                    {selected && <Check size={14} strokeWidth={3} />}
                </span>
            </div>

            <p className="text-3xl font-extrabold tabular-nums text-[#f3ecf7]">{formatINR(pass.price)}</p>

            <ul className="space-y-1.5" aria-label="Days covered">
                {FEST_DAYS.map((day) => {
                    const included = covered.includes(day)
                    const label = days.find((entry) => Number(entry.day) === day)?.label
                    return (
                        <li key={day} className={cx('flex items-center gap-2 text-sm', included ? 'text-[#f3ecf7]' : 'text-[#7d6c89] line-through')}>
                            {included ? (
                                <Check size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
                            ) : (
                                <Minus size={15} className="shrink-0" aria-hidden="true" />
                            )}
                            <span>
                                Day {day}
                                {label ? ` · ${label}` : ''}
                                {day === 3 ? ' (main pronite)' : ''}
                            </span>
                            <span className="sr-only">{included ? 'included' : 'not included'}</span>
                        </li>
                    )
                })}
            </ul>

            {copy.blurb && <p className="mt-auto text-xs leading-relaxed text-[#9c8aa8]">{copy.blurb}</p>}
        </label>
    )
}
