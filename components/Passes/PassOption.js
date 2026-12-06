import { Check } from 'lucide-react'
import { PASS_COPY, describeDays, passName } from '../../lib/fest'
import { Price } from '../Fest/festive'
import { cx } from '../Fest/ui'
import { DayCoverageList, validDaysOf } from './DayCoverage'

export default function PassOption({ pass, days, name, selected, disabled, onSelect }) {
    const copy = PASS_COPY[pass.tier] || {}
    const covered = validDaysOf(pass)
    const inputId = `pass-${pass.tier}`

    return (
        <label
            htmlFor={inputId}
            className={cx(
                'relative flex h-full flex-col gap-4 rounded-2xl border p-5 transition focus-within:ring-2 focus-within:ring-[#e7c165] focus-within:ring-offset-2 focus-within:ring-offset-[#120a17] motion-safe:duration-300',
                selected
                    ? 'border-[#e7c165] bg-[linear-gradient(160deg,rgba(212,175,78,0.16),rgba(36,21,48,0.95))] shadow-[0_0_0_1px_#e7c165,0_18px_40px_rgba(212,175,78,0.15)]'
                    : 'border-[rgba(212,175,78,0.22)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.6)] motion-safe:hover:-translate-y-0.5'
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
                    <p className="font-display text-xl text-[#f7f0fa]">{copy.name || passName(pass.tier, pass.label)}</p>
                    <p className="text-sm text-[#e7c165]">{describeDays(covered)}</p>
                </div>
                <span
                    className={cx(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition',
                        selected ? 'border-[#e7c165] bg-[#e7c165] text-[#1c1023]' : 'border-[rgba(212,175,78,0.45)]'
                    )}
                    aria-hidden="true"
                >
                    {selected && <Check size={14} strokeWidth={3} />}
                </span>
            </div>

            <Price amount={pass.price} className="text-4xl" />

            <DayCoverageList validDays={covered} days={days} />

            {copy.blurb && <p className="mt-auto text-xs leading-relaxed text-[#a998b5]">{copy.blurb}</p>}
        </label>
    )
}
