import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { api, loginUrl } from '../../lib/api'
import { ORDER_STATUS, formatDateTime, stayDescription, bedGenderNoun } from '../../lib/fest'
import { MY_WORKSHOPS_PATH, ONLINE_REGISTRATION_NOTE, WORKSHOPS_PATH, isWorkshopOrder, joinTitles, orderHasOnline, orderWorkshopTitles, workshopRetryPath } from '../../lib/workshops'
import { externalPaymentPath, isUnderReview } from '../../lib/externalPayment'
import { guestTokenFor } from '../../lib/guestBooking'
import { payForOrder } from '../../lib/orderPayment'
import OrderBreakdown from './OrderBreakdown'
import { Alert, Badge, Button, ButtonLink, Spinner, cx } from './ui'

const POLL_MS = 2500
const MAX_POLL_MS = 60000
const TERMINAL = ['EXPIRED', 'CANCELLED', 'REFUND_REQUIRED']
const REVIEW_STATUS = { label: 'Under verification', tone: 'info' }

const isSettled = (order) =>
    (order.status === 'PAID' && ['DONE', 'FAILED'].includes(order.fulfillment_state)) || TERMINAL.includes(order.status)

const phaseOf = (order) => {
    if (order?.status === 'PAID' && order.fulfillment_state === 'DONE') return 3
    if (order?.status === 'PAID') return 2
    return 1
}

const STEPS = ['Payment', 'Issuing passes', 'Confirmed']
const WORKSHOP_STEPS = ['Payment', 'Registering', 'Confirmed']

function Steps({ phase, failed, spinning, labels = STEPS }) {
    return (
        <ol className="grid grid-cols-3 gap-2" aria-label="Booking progress">
            {labels.map((label, index) => {
                const step = index + 1
                const complete = phase > step || (phase === 3 && step === 3)
                const active = phase === step && !complete
                return (
                    <li key={label} className="flex flex-col items-center gap-2 text-center">
                        <span
                            className={cx(
                                'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold',
                                complete && 'border-emerald-400 bg-emerald-400 text-[#120a17]',
                                active && !failed && 'border-[#e7c165] text-[#e7c165]',
                                active && failed && 'border-red-400 text-red-300',
                                !complete && !active && 'border-white/15 text-[#7d6c89]'
                            )}
                            aria-hidden="true"
                        >
                            {complete ? <Check size={14} strokeWidth={3} /> : active && !failed && spinning ? <Spinner className="h-3.5 w-3.5" /> : step}
                        </span>
                        <span className={cx('text-xs font-semibold', complete || active ? 'text-[#f3ecf7]' : 'text-[#7d6c89]')}>
                            {label}
                            <span className="sr-only">{complete ? ' (done)' : active ? ' (in progress)' : ''}</span>
                        </span>
                    </li>
                )
            })}
        </ol>
    )
}

const workshopHeadline = (order) => {
    if (order.status === 'PAID' && order.fulfillment_state === 'DONE') {
        const titles = joinTitles(orderWorkshopTitles(order))
        return {
            title: titles ? `You're registered for ${titles}` : "You're registered",
            tone: 'success',
            text: orderHasOnline(order) ? ONLINE_REGISTRATION_NOTE : 'Your workshop details are on your profile under My Workshops.',
        }
    }
    if (order.status === 'PAID' && order.fulfillment_state === 'FAILED') {
        return { title: 'Payment received, finishing up', tone: 'warning', text: 'We received your payment but need a moment to finish your workshop registration. Our team has been alerted and will complete it shortly. No action is needed from you.' }
    }
    if (order.status === 'PAID') return { title: 'Payment received', tone: 'info', text: 'We are confirming your workshop registration. This usually takes a few seconds.' }
    return null
}

const headline = (order, polling) => {
    if (!order) return { title: 'Checking your booking…', tone: 'info', text: '' }
    if (isUnderReview(order)) {
        return {
            title: 'Payment under verification',
            tone: 'info',
            text: 'We received your payment details and the Anwesha team is verifying them with Razorpay. Your booking stays held while we check.',
        }
    }
    const workshopCopy = isWorkshopOrder(order) ? workshopHeadline(order) : null
    if (workshopCopy) return workshopCopy
    if (order.channel === 'GUEST' && order.status === 'PAID' && order.fulfillment_state === 'DONE') {
        return {
            title: 'Your pass is confirmed',
            tone: 'success',
            text: 'The pass is on the Anwesha account with your email. If you had no account, we made one and emailed you the login details. Your ticket with the gate QR opens once your ID is verified and tickets are released.',
        }
    }
    if (order.status === 'PAID' && order.fulfillment_state === 'DONE') {
        return order.channel === 'WEBSITE'
            ? { title: 'Your pass is confirmed', tone: 'success', text: 'Your ticket with the gate QR will show in your profile once your ID is verified and tickets are released. We will also email it to you.' }
            : { title: 'Registration confirmed', tone: 'success', text: 'Every member now has an account, their pass, and an email with their login details.' }
    }
    if (order.status === 'PAID' && order.fulfillment_state === 'FAILED') {
        return { title: 'Payment received, finishing up', tone: 'warning', text: 'We received your payment but need a moment to finish issuing passes. Our team has been alerted and will complete it shortly. No action is needed from you.' }
    }
    if (order.status === 'PAID') return { title: 'Payment received', tone: 'info', text: 'We are issuing passes now. This usually takes a few seconds.' }
    if (order.status === 'PAY_LATER' && !polling) {
        return { title: 'Registered, payment pending', tone: 'info', text: 'Members are registered. Complete the payment from the leader portal before the due date.' }
    }
    if (order.status === 'PENDING_PAYMENT' || order.status === 'PAY_LATER') {
        return polling
            ? { title: 'Waiting for payment confirmation', tone: 'info', text: 'Hold on while the bank confirms your payment.' }
            : { title: 'Payment not completed', tone: 'warning', text: order.hold_expires_at ? `Your booking is held until ${formatDateTime(order.hold_expires_at)}. You can try paying again before then.` : 'You can try paying again.' }
    }
    if (order.status === 'EXPIRED') return { title: 'Checkout expired', tone: 'warning', text: 'The hold on this booking ran out before payment was confirmed. If money was deducted, it will be refunded automatically.' }
    if (order.status === 'CANCELLED') return { title: 'Booking cancelled', tone: 'warning', text: 'This checkout was cancelled. You have not been charged for it.' }
    return { title: 'Refund in progress', tone: 'danger', text: 'Part of this booking could not be fulfilled. Our team will process a refund for the affected items.' }
}

/** A guest has no profile to pay from, so they pay again right here. */
function GuestPayAgain({ orderId }) {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const pay = async () => {
        setBusy(true)
        setError('')
        const payment = await payForOrder(orderId, guestTokenFor(orderId))
        setBusy(false)
        if (!payment.ok) setError(payment.message)
    }
    return (
        <div className="space-y-2">
            <Button variant="secondary" className="w-full" onClick={pay} loading={busy} loadingLabel="Starting…">
                Try paying again
            </Button>
            {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
        </div>
    )
}

export default function BookingTracker({ bookingId, gatewayKind }) {
    const [order, setOrder] = useState(null)
    const [state, setState] = useState('loading')
    const [error, setError] = useState('')
    const shouldPoll = gatewayKind === 'success' || gatewayKind === 'timeout'

    useEffect(() => {
        if (!bookingId) return undefined
        let cancelled = false
        let timer = null
        const started = Date.now()

        const tick = async () => {
            const result = await api.get(`/fest/orders/${encodeURIComponent(bookingId)}`, { token: guestTokenFor(bookingId) })
            if (cancelled) return
            if (result.ok) {
                const next = result.data.order
                setOrder(next)
                setError('')
                if (isSettled(next) || isUnderReview(next) || (!shouldPoll && next.status !== 'PAID')) {
                    setState('done')
                    return
                }
            } else if (result.status === 401) {
                setState('unauthorized')
                return
            } else if (result.status === 404 || result.status === 403) {
                setState('error')
                setError(result.message || 'We could not find this booking.')
                return
            }
            if (Date.now() - started >= MAX_POLL_MS) {
                setState('timeout')
                return
            }
            setState('polling')
            timer = setTimeout(tick, POLL_MS)
        }

        tick()
        return () => {
            cancelled = true
            if (timer) clearTimeout(timer)
        }
    }, [bookingId, shouldPoll])

    if (state === 'unauthorized') {
        return (
            <Alert tone="info" title="Log in to see your booking" action={<ButtonLink href={loginUrl(`/payment-status?booking=${encodeURIComponent(bookingId)}`)} size="sm">Log in</ButtonLink>}>
                Booking {bookingId} belongs to your Anwesha account.
            </Alert>
        )
    }

    if (state === 'error') {
        return <Alert tone="danger" title="Booking not found">{error}</Alert>
    }

    const polling = state === 'loading' || state === 'polling'
    const reviewing = isUnderReview(order)
    const copy = headline(order, polling)
    const status = reviewing ? REVIEW_STATUS : order ? ORDER_STATUS[order.status] : null
    const stalled = Boolean(order) && !reviewing && (TERMINAL.includes(order.status) || order.fulfillment_state === 'FAILED' || (!polling && order.status !== 'PAID'))
    const isWorkshop = isWorkshopOrder(order)
    const isGuest = order?.channel === 'GUEST'
    const isPortal = order && !isWorkshop && !isGuest && order.channel !== 'WEBSITE' && order.form_id
    const portalHref = isPortal ? `/portal/${encodeURIComponent(order.form_id)}?tab=checkout` : ''
    const links = isWorkshop
        ? {
              home: order.status === 'PAID' ? MY_WORKSHOPS_PATH : '/profile',
              homeLabel: order.status === 'PAID' ? 'Go to My Workshops' : 'View my profile',
              retry: workshopRetryPath(order),
              browse: WORKSHOPS_PATH,
              browseLabel: 'Back to workshops',
          }
        : isGuest
        ? {
              home: loginUrl('/profile'),
              homeLabel: order.status === 'PAID' ? 'Log in to see your pass' : 'Log in',
              browse: order.status === 'PAID' ? '/events' : '/anweshapass',
              browseLabel: order.status === 'PAID' ? 'Explore events' : 'Back to passes',
          }
        : {
              home: portalHref || '/profile',
              homeLabel: isPortal ? 'Back to leader portal' : 'View my pass',
              retry: portalHref || '/profile',
              browse: '/events',
              browseLabel: 'Explore events',
          }

    return (
        <section aria-labelledby="booking-title" aria-live="polite" className="space-y-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="booking-title" className="text-base font-bold text-[#f3ecf7]">Your booking</h2>
                <span className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#c3b5cd]">{bookingId}</span>
                    {status && <Badge tone={status.tone}>{status.label}</Badge>}
                </span>
            </div>

            <Steps phase={phaseOf(order)} failed={stalled} spinning={polling} labels={isWorkshop ? WORKSHOP_STEPS : STEPS} />

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-semibold text-[#f3ecf7]">{copy.title}</p>
                {copy.text && <p className="mt-1 text-sm leading-relaxed text-[#c3b5cd]">{copy.text}</p>}
                {state === 'timeout' && (
                    <p className="mt-2 text-sm text-amber-200">
                        This is taking longer than usual. We will email you once it is confirmed, and it will show in your {isPortal ? 'portal' : isWorkshop ? 'profile under My Workshops' : 'profile'}.
                    </p>
                )}
                {order?.refund_notes?.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#c3b5cd]">
                        {order.refund_notes.map((note) => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                )}
            </div>

            {order?.allocations?.length > 0 && order.channel === 'WEBSITE' && (
                <ul className="space-y-1 text-sm text-[#c3b5cd]">
                    {order.allocations.map((allocation, index) => (
                        <li key={`${allocation.variant}-${allocation.gender}-${index}`}>
                            {stayDescription(allocation.variant)} for {bedGenderNoun(allocation.gender)}
                        </li>
                    ))}
                </ul>
            )}

            {order && (
                <OrderBreakdown
                    items={order.items}
                    grossAmount={order.gross_amount}
                    discountAmount={order.discount_amount}
                    totalAmount={order.total_amount}
                    couponCode={order.coupon_code}
                    maxItems={6}
                />
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <ButtonLink href={links.home}>{links.homeLabel}</ButtonLink>
                {reviewing ? (
                    <ButtonLink href={externalPaymentPath(order.payment_review_id)} variant="secondary">
                        View payment status
                    </ButtonLink>
                ) : isGuest && order.status === 'PENDING_PAYMENT' && !polling ? (
                    <GuestPayAgain orderId={order.order_id} />
                ) : (order?.status === 'PENDING_PAYMENT' || order?.status === 'PAY_LATER') && !polling ? (
                    <ButtonLink href={links.retry} variant="secondary">
                        Try paying again
                    </ButtonLink>
                ) : isWorkshop && ['EXPIRED', 'CANCELLED'].includes(order.status) ? (
                    <ButtonLink href={links.retry} variant="secondary">
                        Register again
                    </ButtonLink>
                ) : (
                    <ButtonLink href={links.browse} variant="secondary">
                        {links.browseLabel}
                    </ButtonLink>
                )}
            </div>
        </section>
    )
}
