import { useEffect, useRef } from 'react'
import { CalendarDays, Clock, ExternalLink, IndianRupee, MapPin, Video } from 'lucide-react'
import { formatDateTime, formatINR } from '../../lib/fest'
import { useMyWorkshops } from '../../lib/useWorkshops'
import {
    MEETING_PENDING_NOTE,
    REGISTRATION_STATUS,
    WORKSHOPS_PATH,
    isRegistrationActive,
    joinTitles,
    modeLabel,
    orderWorkshopTitles,
    safeExternalUrl,
    workshopDates,
} from '../../lib/workshops'
import { isUnderReview } from '../../lib/externalPayment'
import ReviewNotice from '../ExternalPayment/ReviewNotice'
import { LiveBadge } from '../Fest/festive'
import { Badge, ButtonLink, buttonClass } from '../Fest/ui'
import WorkshopPoster from '../Workshops/WorkshopPoster'
import ui from '../../styles/profile-page.module.css'

const SECTION_ID = 'my-workshops'

const statusCopy = (status) => {
    if (REGISTRATION_STATUS[status]) return REGISTRATION_STATUS[status]
    const label = String(status || 'Registered').replace(/_/g, ' ').toLowerCase()
    return { label: label.charAt(0).toUpperCase() + label.slice(1), tone: 'neutral' }
}

function Detail({ icon: Icon, children }) {
    return (
        <li className="flex items-start gap-2">
            <Icon size={15} className="mt-0.5 shrink-0 text-[#c79bff]" aria-hidden="true" />
            <span className="min-w-0">{children}</span>
        </li>
    )
}

function JoinSession({ registration, titleId }) {
    const link = registration.meeting?.live ? safeExternalUrl(registration.meeting.link) : null
    const hintId = `${titleId}-join-hint`

    if (link) {
        return (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <a href={link} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md', 'self-start')} aria-describedby={hintId}>
                    <Video size={16} aria-hidden="true" />
                    Join session
                    <ExternalLink size={14} aria-hidden="true" />
                </a>
                <p id={hintId} className="text-xs text-emerald-200">
                    The session is live. The link opens in a new tab.
                </p>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button type="button" disabled aria-describedby={hintId} className={buttonClass('secondary', 'md', 'self-start')}>
                <Video size={16} aria-hidden="true" />
                Join session
            </button>
            <p id={hintId} className="text-xs text-[#a99bbb]">
                {MEETING_PENDING_NOTE}
            </p>
        </div>
    )
}

function WorkshopRegistrationCard({ registration }) {
    const titleId = `my-workshop-${registration.workshop_id}`
    const online = registration.mode === 'ONLINE'
    const active = isRegistrationActive(registration)
    const live = online && active && Boolean(registration.meeting?.live) && Boolean(safeExternalUrl(registration.meeting?.link))
    const status = statusCopy(registration.status)
    const dates = workshopDates(registration)
    const venue = String(registration.venue || '').trim()
    const registeredAt = formatDateTime(registration.registered_at)

    return (
        <li
            aria-labelledby={titleId}
            className={
                live
                    ? 'flex gap-4 rounded-2xl border border-[rgba(242,226,121,0.55)] bg-[rgba(55,15,88,0.45)] p-4 shadow-[0_0_24px_rgba(242,226,121,0.12)]'
                    : 'flex gap-4 rounded-2xl border border-[rgba(178,83,255,0.22)] bg-[rgba(55,15,88,0.35)] p-4'
            }
        >
            <WorkshopPoster workshop={registration} compact sizes="96px" className="w-20 shrink-0 self-start rounded-xl border border-white/10 sm:w-24" />
            <div className="min-w-0 flex-1 space-y-3">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 id={titleId} className="text-lg font-bold leading-snug text-white">
                            {registration.title}
                        </h3>
                        {live && <LiveBadge />}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={online ? 'info' : 'gold'}>
                            {online ? <Video size={12} aria-hidden="true" /> : <MapPin size={12} aria-hidden="true" />}
                            {modeLabel(registration.mode)}
                        </Badge>
                        <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                </div>

                <ul className="space-y-1 text-sm text-[#d6cce3]">
                    <Detail icon={CalendarDays}>{dates || 'Dates to be announced'}</Detail>
                    {registration.duration_label && <Detail icon={Clock}>{registration.duration_label}</Detail>}
                    {!online && <Detail icon={MapPin}>{venue || 'Venue to be announced'}</Detail>}
                    <Detail icon={IndianRupee}>
                        {Number(registration.amount) > 0 ? `${formatINR(registration.amount)} paid` : 'Free registration'}
                        {registeredAt ? <span className="text-[#a99bbb]"> · registered {registeredAt}</span> : null}
                    </Detail>
                </ul>

                {online && active && <JoinSession registration={registration} titleId={titleId} />}
            </div>
        </li>
    )
}

export default function MyWorkshops() {
    const { registrations, orders, loading } = useMyWorkshops({ live: true })
    const sectionRef = useRef(null)
    const scrolled = useRef(false)
    const reviewing = orders.filter(isUnderReview)
    const visible = !loading && (registrations.length > 0 || reviewing.length > 0)

    useEffect(() => {
        if (!visible || scrolled.current || window.location.hash !== `#${SECTION_ID}`) return
        scrolled.current = true
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        sectionRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }, [visible])

    if (!visible) return null

    return (
        <section id={SECTION_ID} ref={sectionRef} className={`${ui.panel} scroll-mt-28`} aria-labelledby="my-workshops-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="my-workshops-title" className={ui.sectionTitle} style={{ margin: 0 }}>
                    My Workshops
                </h2>
                <ButtonLink href={WORKSHOPS_PATH} variant="ghost" size="sm">
                    Browse workshops
                </ButtonLink>
            </div>
            {reviewing.length > 0 && (
                <div className={registrations.length > 0 ? 'mb-4 space-y-3' : 'space-y-3'}>
                    {reviewing.map((order) => (
                        <ReviewNotice key={order.order_id} paymentId={order.payment_review_id}>
                            {`We received your payment details for ${joinTitles(orderWorkshopTitles(order)) || `booking ${order.order_id}`}. Your registration appears here once the Anwesha team verifies the payment.`}
                        </ReviewNotice>
                    ))}
                </div>
            )}
            {registrations.length > 0 && (
                <ul className="grid gap-4 lg:grid-cols-2">
                    {registrations.map((registration) => (
                        <WorkshopRegistrationCard key={`${registration.workshop_id}-${registration.order_id || ''}`} registration={registration} />
                    ))}
                </ul>
            )}
        </section>
    )
}
