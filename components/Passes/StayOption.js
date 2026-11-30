import { BedDouble, Check } from 'lucide-react'
import { STAY_COPY, bedGenderNoun, formatINR } from '../../lib/fest'
import { cx } from '../Fest/ui'

const bedsCopy = (variant, gender) => {
    const available = variant.available || {}
    if (!gender) return `Beds left: ${available.MALE ?? 0} for men · ${available.FEMALE ?? 0} for women`
    const left = Number(available[gender] || 0)
    if (left <= 0) return `Fully booked for ${bedGenderNoun(gender)}`
    return `${left} bed${left === 1 ? '' : 's'} left for ${bedGenderNoun(gender)}`
}

export function NoStayOption({ name, selected, disabled, onSelect }) {
    return (
        <label
            htmlFor="stay-none"
            className={cx(
                'flex items-center gap-3 rounded-2xl border px-5 py-4 transition focus-within:ring-2 focus-within:ring-[#e7c165]',
                selected ? 'border-[#e7c165] bg-[rgba(212,175,78,0.08)]' : 'border-[rgba(212,175,78,0.2)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.55)]'
            )}
        >
            <input id="stay-none" type="radio" name={name} value="" checked={selected} disabled={disabled} onChange={() => onSelect('')} className="sr-only" />
            <span
                className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-[#e7c165] bg-[#e7c165] text-[#1c1023]' : 'border-[rgba(212,175,78,0.4)]')}
                aria-hidden="true"
            >
                {selected && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="text-sm font-semibold text-[#f3ecf7]">No stay, I will arrange my own</span>
        </label>
    )
}

export default function StayOption({ variant, name, gender, selected, disabled, reason, onSelect }) {
    const copy = STAY_COPY[variant.variant] || {}
    const inputId = `stay-${variant.variant}`
    const full = gender ? Number(variant.available?.[gender] || 0) <= 0 : false

    return (
        <label
            htmlFor={inputId}
            className={cx(
                'flex flex-col gap-3 rounded-2xl border p-5 transition focus-within:ring-2 focus-within:ring-[#e7c165] sm:flex-row sm:items-center',
                selected ? 'border-[#e7c165] bg-[rgba(212,175,78,0.1)] shadow-[0_0_0_1px_#e7c165]' : 'border-[rgba(212,175,78,0.2)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.55)]'
            )}
        >
            <input
                id={inputId}
                type="radio"
                name={name}
                value={variant.variant}
                checked={selected}
                disabled={disabled}
                onChange={() => onSelect(variant.variant)}
                className="sr-only"
                aria-describedby={`${inputId}-beds`}
            />
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(212,175,78,0.12)] text-[#e7c165]" aria-hidden="true">
                <BedDouble size={22} />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-[#f3ecf7]">{copy.name || variant.label}</span>
                <span className="block text-sm text-[#c3b5cd]">{copy.summary || variant.label} · all 3 days</span>
                <span id={`${inputId}-beds`} className={cx('mt-1 block text-xs font-semibold', full ? 'text-red-300' : 'text-emerald-300')}>
                    {reason || bedsCopy(variant, gender)}
                </span>
            </span>
            <span className="text-xl font-extrabold tabular-nums text-[#f3ecf7]">{formatINR(variant.price)}</span>
        </label>
    )
}
