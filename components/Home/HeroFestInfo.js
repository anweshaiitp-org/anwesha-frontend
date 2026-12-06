import { CalendarDays } from 'lucide-react'
import { useFestCatalog } from '../../lib/useFestCatalog'
import Countdown from '../Fest/Countdown'
import { Skeleton } from '../Fest/festive'

export default function HeroFestInfo() {
    const { loading, dateRange, festStartsAt } = useFestCatalog()

    if (loading) {
        return (
            <div className="relative z-[3] mt-4 flex flex-col items-center gap-3" aria-hidden="true">
                <Skeleton className="h-9 w-64 rounded-full" />
            </div>
        )
    }

    if (!dateRange) return null

    return (
        <div className="relative z-[3] mt-4 flex flex-col items-center gap-4 px-4 font-sans motion-safe:animate-rise-in">
            <p className="inline-flex items-center gap-2 rounded-full border border-[rgba(242,226,121,0.45)] bg-black/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F2E279] shadow-[0_0_24px_rgba(242,226,121,0.18)] backdrop-blur-sm sm:text-sm">
                <CalendarDays size={16} aria-hidden="true" />
                <span>
                    {dateRange}
                    <span className="hidden sm:inline"> · IIT Patna</span>
                </span>
            </p>
            <Countdown target={festStartsAt} />
        </div>
    )
}
