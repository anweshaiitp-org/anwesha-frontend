import { CalendarDays, Clock, Music, PartyPopper, Sparkles } from 'lucide-react'
import { PASS_TIERS, PASS_VALID_DAYS, formatDayDate, formatTime } from '../../lib/fest'
import { GlassCard } from '../Fest/festive'
import { shortPassName, validDaysOf } from './DayCoverage'

const DAY_ICONS = [Sparkles, Music, PartyPopper]

const tiersFor = (day, passes) => {
    const source = passes?.length ? passes : PASS_TIERS.map((tier) => ({ tier, valid_days: PASS_VALID_DAYS[tier] }))
    return source.filter((pass) => validDaysOf(pass).includes(Number(day)))
}

export default function DayTimeline({ days, passes }) {
    if (!days?.length) {
        return (
            <GlassCard className="flex items-center gap-3 p-6 text-sm text-[#c3b5cd]">
                <CalendarDays size={20} className="shrink-0 text-[#e7c165]" aria-hidden="true" />
                The fest dates will be announced soon. Every pass includes Day 3.
            </GlassCard>
        )
    }

    return (
        <ol className="relative grid gap-5 md:grid-cols-3 md:gap-6" aria-label="Fest days">
            <span
                aria-hidden="true"
                className="absolute bottom-6 left-[1.55rem] top-6 w-px bg-[linear-gradient(180deg,transparent,rgba(231,193,101,0.55),transparent)] md:bottom-auto md:left-[16%] md:right-[16%] md:top-[1.55rem] md:h-px md:w-auto md:bg-[linear-gradient(90deg,transparent,rgba(231,193,101,0.55),transparent)]"
            />
            {days.map((entry, index) => {
                const day = Number(entry.day)
                const Icon = DAY_ICONS[index % DAY_ICONS.length]
                const date = formatDayDate(entry.opens_at)
                const opens = formatTime(entry.opens_at)
                const closes = formatTime(entry.closes_at)
                const tiers = tiersFor(day, passes)
                return (
                    <li
                        key={day}
                        className="relative pl-16 motion-safe:animate-rise-in md:flex md:flex-col md:items-center md:pl-0"
                        style={{ animationDelay: `${index * 110}ms` }}
                    >
                        <span
                            className="absolute left-0 top-0 z-10 flex h-[3.1rem] w-[3.1rem] items-center justify-center rounded-full border border-[rgba(231,193,101,0.45)] bg-[#241530] text-[#e7c165] md:static"
                            aria-hidden="true"
                        >
                            <Icon size={22} />
                        </span>
                        <GlassCard className="flex flex-col gap-2 p-5 md:mt-5 md:w-full md:items-center md:text-center">
                            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e7c165]">Day {day}</p>
                            <h3 className="font-display text-2xl text-[#f7f0fa]">{entry.label || `Day ${day}`}</h3>
                            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#d8cbe2] md:justify-center">
                                <span className="inline-flex items-center gap-1.5">
                                    <CalendarDays size={14} aria-hidden="true" />
                                    {date || 'Date to be announced'}
                                </span>
                                {opens && closes && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Clock size={14} aria-hidden="true" />
                                        {opens} – {closes}
                                    </span>
                                )}
                            </p>
                            {tiers.length > 0 && (
                                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#a998b5] md:justify-center">
                                    <span>Included in</span>
                                    {tiers.map((pass) => (
                                        <span
                                            key={pass.tier}
                                            className="rounded-full bg-white/5 px-2 py-0.5 font-semibold text-[#e9ddf0] ring-1 ring-inset ring-white/10"
                                        >
                                            {shortPassName(pass.tier, pass.label)}
                                        </span>
                                    ))}
                                </p>
                            )}
                        </GlassCard>
                    </li>
                )
            })}
        </ol>
    )
}
