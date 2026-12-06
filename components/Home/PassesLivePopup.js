import { useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BedDouble, CalendarDays } from 'lucide-react'
import Modal from '../Fest/Modal'
import { AuthContext } from '../authContext'
import { api } from '../../lib/api'
import { formatINR, istDateKey } from '../../lib/fest'
import { useFestCatalog } from '../../lib/useFestCatalog'
import { HELD_STATUSES } from '../../lib/useFestMe'
import { GoldText, LiveBadge, Sparkles } from '../Fest/festive'
import { buttonClass } from '../Fest/ui'
import { TierMiniCard } from '../Passes/TierCard'

const STORAGE_KEY = 'anwesha_passes_popup_seen'
const DELAY_MS = 1200

const seenToday = () => {
    try {
        return window.localStorage.getItem(STORAGE_KEY) === istDateKey()
    } catch {
        return false
    }
}

const markSeen = () => {
    try {
        window.localStorage.setItem(STORAGE_KEY, istDateKey())
        return true
    } catch {
        return false
    }
}

const holdsPass = async () => {
    const result = await api.get('/fest/me')
    return result.ok && HELD_STATUSES.includes(result.data?.entitlement?.pass?.status)
}

function Banner({ dateRange }) {
    return (
        <div
            aria-hidden="true"
            className="relative isolate overflow-hidden border-b border-[rgba(231,193,101,0.25)] bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.5),transparent_65%),linear-gradient(135deg,#2b1838,#1c1023)] px-5 pb-4 pt-5 text-center sm:px-6 sm:pb-6 sm:pt-7"
        >
            <Sparkles />
            <LiveBadge label="On sale now" className="px-3 py-1 text-[11px]" />
            <p className="mt-3 font-display text-3xl leading-none text-[#f7f0fa] motion-safe:animate-rise-in sm:text-5xl">
                Anwesha <GoldText>Passes</GoldText>
            </p>
            {dateRange && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#e9ddf0]">
                    <CalendarDays size={15} className="text-[#e7c165]" />
                    {dateRange} · IIT Patna
                </p>
            )}
        </div>
    )
}

export default function PassesLivePopup() {
    const auth = useContext(AuthContext)
    const { passesLive, passes, dateRange, stayOpen, stayStartingPrice } = useFestCatalog()
    const [open, setOpen] = useState(false)
    const loggedIn = Boolean(auth?.isAuth)
    const mustChangePassword = Boolean(auth?.mustChangePassword)

    useEffect(() => {
        if (!passesLive || mustChangePassword || seenToday()) return undefined
        let cancelled = false
        let timer
        const wait = new Promise((resolve) => {
            timer = setTimeout(resolve, DELAY_MS)
        })
        const holder = loggedIn ? holdsPass() : Promise.resolve(false)
        Promise.all([holder, wait]).then(([holds]) => {
            if (cancelled || holds || seenToday()) return
            markSeen()
            setOpen(true)
        })
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [passesLive, loggedIn, mustChangePassword])

    if (!open) return null

    const close = () => setOpen(false)

    return (
        <Modal
            open={open}
            onClose={close}
            size="lg"
            banner={<Banner dateRange={dateRange} />}
            title="Fest passes are live"
            description={`Pick 1, 2 or all 3 days${dateRange ? ` of Anwesha, ${dateRange} at IIT Patna` : ''}. Every pass includes Day 3.`}
            footer={
                <>
                    <Link href="/anweshapass#teams" onClick={close} className={buttonClass('secondary', 'md', 'w-full sm:w-auto')}>
                        Coming with your college?
                    </Link>
                    <Link href="/anweshapass" onClick={close} className={buttonClass('primary', 'md', 'w-full sm:w-auto')} data-autofocus>
                        Grab your pass
                        <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                </>
            }
        >
            <ul className="grid gap-3 sm:grid-cols-3" aria-label="Pass tiers">
                {passes.map((pass, index) => (
                    <TierMiniCard key={pass.tier} pass={pass} index={index} />
                ))}
            </ul>
            {stayOpen && stayStartingPrice !== null && (
                <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-[rgba(231,193,101,0.25)] bg-[rgba(212,175,78,0.08)] px-4 py-3 text-sm text-[#f3ecf7]">
                    <BedDouble size={18} className="mt-0.5 shrink-0 text-[#e7c165]" aria-hidden="true" />
                    <span>
                        Basic &amp; Pro stays from <strong className="text-[#F2E279]">{formatINR(stayStartingPrice)}</strong> for all 3 days — limited beds.
                    </span>
                </p>
            )}
        </Modal>
    )
}
