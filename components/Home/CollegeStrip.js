import Link from 'next/link'
import { ArrowRight, Users } from 'lucide-react'
import { GlassCard } from '../Fest/festive'

export default function CollegeStrip() {
    return (
        <GlassCard className="mx-auto mt-10 flex max-w-6xl flex-col items-start gap-4 p-5 font-sans sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
                <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023]"
                    aria-hidden="true"
                >
                    <Users size={22} />
                </span>
                <div>
                    <p className="font-display text-2xl text-[#f7f0fa]">Coming with your college?</p>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#c9bfd4]">
                        Register as a contingent or a group. One leader signs everyone up, picks passes and stays, and handles payment through a private link.
                    </p>
                </div>
            </div>
            <Link
                href="/anweshapass#teams"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[rgba(212,175,78,0.45)] px-5 py-2.5 text-sm font-semibold text-[#F2E279] transition hover:bg-[rgba(212,175,78,0.1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165] focus-visible:ring-offset-2 focus-visible:ring-offset-[#120a17]"
            >
                Contingent &amp; group registration
                <ArrowRight size={16} aria-hidden="true" />
            </Link>
        </GlassCard>
    )
}
