import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import styles from '../../styles/homepage.module.css'
import { formatDayDate, formatINR } from '../../lib/fest'
import { useFestCatalog } from '../../lib/useFestCatalog'
import { GlassCard, LiveBadge, Skeleton, Sparkles } from '../Fest/festive'
import { cx } from '../Fest/ui'
import TierCard from '../Passes/TierCard'
import CollegeStrip from './CollegeStrip'

function DropSoon({ dateRange, festDays }) {
    return (
        <GlassCard className="mx-auto max-w-4xl overflow-hidden p-6 text-center sm:p-10">
            <Sparkles />
            <p className="font-display text-3xl text-[#f7f0fa] sm:text-4xl">Passes drop soon</p>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#c9bfd4] sm:text-base">
                Choose 1, 2 or all 3 days. Every pass includes Day 3. Sales open right here, so keep an eye on this page.
            </p>
            {dateRange && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-[rgba(231,193,101,0.35)] bg-[rgba(212,175,78,0.08)] px-4 py-1.5 text-sm font-semibold text-[#F2E279]">
                    <CalendarDays size={16} aria-hidden="true" />
                    {dateRange} · IIT Patna
                </p>
            )}
            {festDays.length > 0 && (
                <ol className="mx-auto mt-6 grid max-w-2xl gap-3 sm:grid-cols-3" aria-label="Fest days">
                    {festDays.map((day) => (
                        <li key={day.day} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left">
                            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e7c165]">Day {day.day}</p>
                            <p className="mt-1 truncate font-semibold text-[#f3ecf7]">{day.label || `Day ${day.day}`}</p>
                            <p className="text-xs text-[#a998b5]">{formatDayDate(day.opens_at) || 'Date to be announced'}</p>
                        </li>
                    ))}
                </ol>
            )}
            <Link
                href="/anweshapass"
                className="mt-8 inline-flex items-center gap-2 rounded-xl border border-[rgba(212,175,78,0.45)] px-5 py-2.5 text-sm font-semibold text-[#F2E279] transition hover:bg-[rgba(212,175,78,0.1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]"
            >
                See what each pass covers
            </Link>
        </GlassCard>
    )
}

export default function PassesSection() {
    const { loading, passesLive, passes, festDays, dateRange, startingPrice } = useFestCatalog()

    return (
        <section aria-labelledby="home-passes-heading" className="relative z-10 w-full px-5 py-16 font-sans sm:px-8 sm:py-24">
            <div className={styles.sexy_title}>
                <h2 id="home-passes-heading" className="font-display">
                    Fest Passes
                </h2>
                <h3>{passesLive ? 'Pick your days at Anwesha' : 'Three days of Anwesha, your pick'}</h3>
            </div>

            <div className="mx-auto mt-10 w-full max-w-6xl sm:mt-14">
                {loading ? (
                    <ul className="grid gap-5 md:grid-cols-3" aria-hidden="true">
                        {[0, 1, 2].map((key) => (
                            <li key={key}>
                                <Skeleton className="h-96 w-full rounded-2xl" />
                            </li>
                        ))}
                    </ul>
                ) : passesLive ? (
                    <>
                        <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-sm text-[#e9ddf0]">
                            <LiveBadge label="On sale now" className="px-3 py-1 text-[11px]" />
                            {startingPrice !== null && <span>From {formatINR(startingPrice)}</span>}
                            {dateRange && (
                                <span className="inline-flex items-center gap-1.5">
                                    <CalendarDays size={15} className="text-[#e7c165]" aria-hidden="true" />
                                    {dateRange}
                                </span>
                            )}
                        </div>
                        <ul className="grid gap-5 pt-3 md:grid-cols-3">
                            {passes.map((pass, index) => (
                                <TierCard key={pass.tier} pass={pass} days={festDays} index={index} />
                            ))}
                        </ul>
                        <div className="mt-10 flex justify-center">
                            <Link href="/anweshapass#passes" className={cx(styles.sexy_button, styles.sexy_button_small, styles.hero_cta)}>
                                Get your pass
                            </Link>
                        </div>
                    </>
                ) : (
                    <DropSoon dateRange={dateRange} festDays={festDays} />
                )}
            </div>

            <CollegeStrip />
        </section>
    )
}
