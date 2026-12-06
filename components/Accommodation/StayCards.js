import { BedDouble, MapPin, ShieldCheck, Ticket, Users } from 'lucide-react'
import { STAY_COPY, STAY_VARIANTS, stayName } from '../../lib/fest'
import { bedsLeft } from '../../lib/useFestCatalog'
import { GlassCard, Price, ScarcityChip, Skeleton } from '../Fest/festive'
import { cx } from '../Fest/ui'

export const STAY_RULES = [
    {
        icon: Ticket,
        title: 'Booked with your pass',
        text: 'Add a stay while buying your fest pass, or later if you already hold one.',
    },
    {
        icon: Users,
        title: 'Separate hostels for men and women',
        text: 'Beds are allotted by gender, so your profile must say Male or Female.',
    },
    {
        icon: ShieldCheck,
        title: '24/7 campus security',
        text: 'Round-the-clock security and a hospitality help desk on campus.',
    },
    {
        icon: MapPin,
        title: 'Walk to every venue',
        text: 'Stages, arenas and food courts are a short walk from your bed.',
    },
]

const VARIANT_ICONS = { BASIC: Users, PRO: BedDouble }

const GENDERS = [
    { key: 'MALE', label: 'Men' },
    { key: 'FEMALE', label: 'Women' },
]

function StayCard({ variant, data, index }) {
    const Icon = VARIANT_ICONS[variant] || BedDouble
    const copy = STAY_COPY[variant] || {}
    const soldOut = Boolean(data) && GENDERS.every((gender) => bedsLeft(data, gender.key) <= 0)
    return (
        <GlassCard
            as="li"
            className={cx('flex h-full flex-col gap-4 p-5 motion-safe:animate-rise-in sm:p-6', soldOut && 'opacity-80')}
            style={{ animationDelay: `${index * 100}ms` }}
        >
            <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(212,175,78,0.14)] text-[#e7c165]" aria-hidden="true">
                    <Icon size={22} />
                </span>
                <div className="min-w-0">
                    <h3 className="font-display text-2xl text-[#f7f0fa]">{stayName(variant, data?.label)}</h3>
                    <p className="text-sm text-[#c3b5cd]">{copy.summary}</p>
                </div>
            </div>
            {data ? (
                <Price amount={data.price} className="text-3xl" suffix="for all 3 days" />
            ) : (
                <p className="text-sm font-semibold uppercase tracking-wider text-[#e7c165]">Opens soon · all 3 days</p>
            )}
            {data && (
                <dl className="mt-auto grid grid-cols-2 gap-2">
                    {GENDERS.map((gender) => (
                        <div key={gender.key} className="flex flex-col gap-1.5 rounded-xl bg-white/[0.04] px-3 py-2.5 ring-1 ring-inset ring-white/10">
                            <dt className="text-xs font-semibold uppercase tracking-wider text-[#a998b5]">{gender.label}</dt>
                            <dd>
                                <ScarcityChip left={bedsLeft(data, gender.key)} />
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
        </GlassCard>
    )
}

export default function StayCards({ variants, loading, className }) {
    if (loading) {
        return (
            <ul className={cx('grid gap-4 sm:grid-cols-2', className)} aria-busy="true" aria-label="Loading stays">
                {STAY_VARIANTS.map((variant) => (
                    <li key={variant}>
                        <Skeleton className="h-56 w-full rounded-2xl" />
                    </li>
                ))}
            </ul>
        )
    }
    const byVariant = new Map((variants || []).map((entry) => [entry.variant, entry]))
    return (
        <ul className={cx('grid gap-4 sm:grid-cols-2', className)} aria-label="Stay options">
            {STAY_VARIANTS.map((variant, index) => (
                <StayCard key={variant} variant={variant} data={byVariant.get(variant) || null} index={index} />
            ))}
        </ul>
    )
}

export function StayRules({ className, compact }) {
    return (
        <ul className={cx('grid gap-3', compact ? 'sm:grid-cols-2' : '', className)}>
            {STAY_RULES.map((rule) => {
                const Icon = rule.icon
                return (
                    <li key={rule.title} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[rgba(212,175,78,0.12)] text-[#e7c165]"
                            aria-hidden="true"
                        >
                            <Icon size={18} />
                        </span>
                        <span className="min-w-0">
                            <span className="block font-semibold text-[#f3ecf7]">{rule.title}</span>
                            <span className="block text-sm leading-relaxed text-[#b9a9c6]">{rule.text}</span>
                        </span>
                    </li>
                )
            })}
        </ul>
    )
}
