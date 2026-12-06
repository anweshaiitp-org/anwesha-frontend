import Link from 'next/link'
import { ArrowRight, CalendarDays, Ticket } from 'lucide-react'
import { PASS_COPY, PASS_TIERS, PASS_VALID_DAYS, describeDays } from '../../lib/fest'
import { GlassCard, Sparkles } from '../Fest/festive'
import { DayChips } from './DayCoverage'

export default function PassesTeaser({ dateRange, teamsHref = '#teams' }) {
    return (
        <GlassCard className="overflow-hidden p-6 text-center sm:p-10">
            <Sparkles />
            <span
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023] shadow-[0_0_30px_rgba(242,226,121,0.35)]"
                aria-hidden="true"
            >
                <Ticket size={28} />
            </span>
            <h3 className="mt-5 font-display text-3xl text-[#f7f0fa] sm:text-4xl">Passes drop soon</h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#c3b5cd] sm:text-base">
                Fest passes go on sale right here. Pick 1, 2 or all 3 days, and every pass includes Day 3.
            </p>
            {dateRange && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[rgba(231,193,101,0.35)] bg-[rgba(212,175,78,0.08)] px-4 py-1.5 text-sm font-semibold text-[#F2E279]">
                    <CalendarDays size={16} aria-hidden="true" />
                    {dateRange} · IIT Patna
                </p>
            )}
            <ul className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
                {PASS_TIERS.map((tier) => (
                    <li key={tier} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <p className="font-semibold text-[#f3ecf7]">{PASS_COPY[tier].name}</p>
                        <p className="text-xs text-[#b9a9c6]">{describeDays(PASS_VALID_DAYS[tier])}</p>
                        <DayChips validDays={PASS_VALID_DAYS[tier]} />
                    </li>
                ))}
            </ul>
            <Link
                href={teamsHref}
                className="mt-8 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#e7c165] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]"
            >
                Coming with your college? See contingent and group registration
                <ArrowRight size={16} aria-hidden="true" />
            </Link>
        </GlassCard>
    )
}
