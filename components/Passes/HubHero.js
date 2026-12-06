import { CalendarDays, MapPin } from 'lucide-react'
import { formatINR } from '../../lib/fest'
import Countdown from '../Fest/Countdown'
import { GoldText, LiveBadge, Skeleton, Sparkles } from '../Fest/festive'
import { Badge, Eyebrow } from '../Fest/ui'

const ANCHORS = [
    { href: '#days', label: 'Fest days' },
    { href: '#passes', label: 'Passes' },
    { href: '#stay', label: 'Stays' },
    { href: '#teams', label: 'College teams' },
    { href: '#faq', label: 'FAQ' },
]

function SaleStatus({ fest }) {
    if (fest.loading) return <Skeleton className="h-7 w-44 rounded-full" />
    if (fest.passesLive) {
        return (
            <span className="flex flex-wrap items-center justify-center gap-2">
                <LiveBadge label="Passes live" className="px-3 py-1 text-[11px]" />
                {fest.startingPrice !== null && (
                    <span className="rounded-full bg-white/5 px-3 py-1 text-sm font-semibold text-[#f3ecf7] ring-1 ring-inset ring-white/15">
                        From {formatINR(fest.startingPrice)}
                    </span>
                )}
            </span>
        )
    }
    return (
        <Badge tone="gold" className="px-3 py-1 text-xs uppercase tracking-wider">
            Passes drop soon
        </Badge>
    )
}

export default function HubHero({ fest }) {
    return (
        <header className="relative isolate overflow-hidden rounded-3xl border border-[rgba(231,193,101,0.25)] bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.28),transparent_60%),linear-gradient(180deg,#241530,#120a17)] px-5 py-12 text-center shadow-[0_30px_80px_rgba(0,0,0,0.5)] sm:px-10 sm:py-16">
            <Sparkles />
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-[linear-gradient(90deg,transparent,rgba(242,226,121,0.8),transparent)]"
            />
            <Eyebrow>Anwesha 2027 · IIT Patna</Eyebrow>
            <h1 className="mt-5 font-display text-5xl leading-none text-[#f7f0fa] motion-safe:animate-rise-in sm:text-6xl lg:text-7xl">
                Fest <GoldText>Passes</GoldText>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#d8cbe2] sm:text-base">
                Pick your days, add a stay right on campus, or bring your whole college along.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
                <SaleStatus fest={fest} />
                {fest.loading ? (
                    <Skeleton className="h-5 w-56" />
                ) : (
                    <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[#e9ddf0]">
                        <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={16} className="text-[#e7c165]" aria-hidden="true" />
                            {fest.dateRange || 'Dates to be announced'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin size={16} className="text-[#e7c165]" aria-hidden="true" />
                            IIT Patna, Bihta
                        </span>
                    </p>
                )}
            </div>
            <Countdown target={fest.festStartsAt} tone="panel" className="mt-8" />
            <nav aria-label="On this page" className="mt-8">
                <ul className="flex flex-wrap justify-center gap-2">
                    {ANCHORS.map((anchor) => (
                        <li key={anchor.href}>
                            <a
                                href={anchor.href}
                                className="inline-flex rounded-full border border-[rgba(231,193,101,0.3)] bg-black/20 px-4 py-1.5 text-sm font-medium text-[#e9ddf0] transition hover:border-[#e7c165] hover:text-[#F2E279] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]"
                            >
                                {anchor.label}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
    )
}
