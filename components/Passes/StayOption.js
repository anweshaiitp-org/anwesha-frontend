import { BedDouble, Check, Users } from 'lucide-react'
import { STAY_COPY, bedGenderNoun } from '../../lib/fest'
import { bedsLeft } from '../../lib/useFestCatalog'
import { Price, ScarcityChip } from '../Fest/festive'
import { cx } from '../Fest/ui'

const VARIANT_ICONS = { BASIC: Users, PRO: BedDouble }

function Radio({ selected, small }) {
    return (
        <span
            className={cx(
                'flex shrink-0 items-center justify-center rounded-full border-2 transition',
                small ? 'h-5 w-5' : 'h-6 w-6',
                selected ? 'border-[#e7c165] bg-[#e7c165] text-[#1c1023]' : 'border-[rgba(212,175,78,0.45)]'
            )}
            aria-hidden="true"
        >
            {selected && <Check size={small ? 12 : 14} strokeWidth={3} />}
        </span>
    )
}

export function NoStayOption({ name, selected, disabled, onSelect }) {
    return (
        <label
            htmlFor="stay-none"
            className={cx(
                'flex items-center gap-3 rounded-2xl border px-5 py-4 transition focus-within:ring-2 focus-within:ring-[#e7c165] focus-within:ring-offset-2 focus-within:ring-offset-[#120a17]',
                selected ? 'border-[#e7c165] bg-[rgba(212,175,78,0.08)]' : 'border-[rgba(212,175,78,0.22)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.6)]'
            )}
        >
            <input id="stay-none" type="radio" name={name} value="" checked={selected} disabled={disabled} onChange={() => onSelect('')} className="sr-only" />
            <Radio selected={selected} small />
            <span className="text-sm font-semibold text-[#f3ecf7]">No stay, I will arrange my own</span>
        </label>
    )
}

function BedsLine({ variant, gender }) {
    if (gender) {
        return (
            <span className="flex flex-wrap items-center gap-2 text-xs text-[#c3b5cd]">
                Beds for {bedGenderNoun(gender)}
                <ScarcityChip left={bedsLeft(variant, gender)} />
            </span>
        )
    }
    return (
        <span className="flex flex-wrap items-center gap-2 text-xs text-[#c3b5cd]">
            Men <ScarcityChip left={bedsLeft(variant, 'MALE')} />
            <span className="ml-1">Women</span> <ScarcityChip left={bedsLeft(variant, 'FEMALE')} />
        </span>
    )
}

export default function StayOption({ variant, name, gender, selected, disabled, reason, onSelect }) {
    const copy = STAY_COPY[variant.variant] || {}
    const inputId = `stay-${variant.variant}`
    const Icon = VARIANT_ICONS[variant.variant] || BedDouble

    return (
        <label
            htmlFor={inputId}
            className={cx(
                'flex flex-col gap-4 rounded-2xl border p-5 transition focus-within:ring-2 focus-within:ring-[#e7c165] focus-within:ring-offset-2 focus-within:ring-offset-[#120a17] sm:flex-row sm:items-center',
                selected
                    ? 'border-[#e7c165] bg-[linear-gradient(160deg,rgba(212,175,78,0.14),rgba(36,21,48,0.95))] shadow-[0_0_0_1px_#e7c165]'
                    : 'border-[rgba(212,175,78,0.22)] bg-[#241530]',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(212,175,78,0.6)]'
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
            <span className="flex items-center gap-3 sm:contents">
                <Radio selected={selected} />
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(212,175,78,0.14)] text-[#e7c165]" aria-hidden="true">
                    <Icon size={22} />
                </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="block font-display text-xl text-[#f7f0fa]">{copy.name || variant.label}</span>
                <span className="block text-sm text-[#c3b5cd]">{copy.summary || variant.label} · all 3 days</span>
                <span id={`${inputId}-beds`}>
                    {reason ? <span className="text-xs font-semibold text-red-300">{reason}</span> : <BedsLine variant={variant} gender={gender} />}
                </span>
            </span>
            <Price amount={variant.price} className="text-2xl" suffix="all 3 days" />
        </label>
    )
}
