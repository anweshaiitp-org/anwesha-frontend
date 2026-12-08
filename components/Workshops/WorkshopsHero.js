import { CalendarDays, GraduationCap, Video } from 'lucide-react'
import { lowestFee } from '../../lib/workshops'
import { formatINR } from '../../lib/fest'
import { GoldText, Skeleton, Sparkles } from '../Fest/festive'
import { Eyebrow } from '../Fest/ui'

const ANCHORS = [
    { href: '#workshops', label: 'Browse workshops' },
    { href: '#register', label: 'Register' },
]

function Highlight({ icon: Icon, children }) {
    return (
        <li className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3.5 py-1.5 text-sm text-[#e9ddf0]">
            <Icon size={16} className="text-[#e7c165]" aria-hidden="true" />
            {children}
        </li>
    )
}

export default function WorkshopsHero({ catalog }) {
    const fee = lowestFee(catalog.workshops)
    const limit = catalog.selectionLimit

    return (
        <header className="relative isolate overflow-hidden rounded-3xl border border-[rgba(231,193,101,0.25)] bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.28),transparent_60%),linear-gradient(180deg,#241530,#120a17)] px-5 py-12 text-center shadow-[0_30px_80px_rgba(0,0,0,0.5)] sm:px-10 sm:py-16">
            <Sparkles />
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-[linear-gradient(90deg,transparent,rgba(242,226,121,0.8),transparent)]"
            />
            <Eyebrow>Anwesha 2027 · IIT Patna</Eyebrow>
            <h1 className="mx-auto mt-5 max-w-3xl font-display text-4xl leading-[1.05] text-[#f7f0fa] motion-safe:animate-rise-in sm:text-6xl lg:text-7xl">
                Workshops at <GoldText>Anwesha 2027</GoldText>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#d8cbe2] sm:text-base">
                Two days of hands-on learning with Anwesha. Join live online from anywhere or attend in person. Pick your workshops, choose a mode for each,
                and register in minutes.
            </p>

            <ul className="mt-7 flex flex-wrap items-center justify-center gap-2" aria-label="Workshop highlights">
                <Highlight icon={CalendarDays}>2-day programs</Highlight>
                <Highlight icon={Video}>Online &amp; offline</Highlight>
                <Highlight icon={GraduationCap}>{catalog.loading ? 'Pick your workshops' : limit === 1 ? 'One workshop per person' : `Pick up to ${limit} workshops`}</Highlight>
            </ul>

            <div className="mt-5 flex h-8 items-center justify-center">
                {catalog.loading ? (
                    <Skeleton className="h-7 w-40 rounded-full" />
                ) : fee !== null ? (
                    <span className="rounded-full bg-white/5 px-4 py-1 text-sm font-semibold text-[#f3ecf7] ring-1 ring-inset ring-white/15">
                        {fee > 0 ? `Fees from ${formatINR(fee)}` : 'Free workshops available'}
                    </span>
                ) : null}
            </div>

            <nav aria-label="On this page" className="mt-7">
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
