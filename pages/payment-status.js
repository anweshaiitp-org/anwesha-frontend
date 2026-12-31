import React, { useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import Link from 'next/link'
import {
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiClock,
    FiCopy,
    FiLoader,
    FiSlash,
    FiXCircle,
} from 'react-icons/fi'
import BookingTracker from '../components/Fest/BookingTracker'
import { Waves } from '../components/Profile/redesign/FlightThread'
import styles from '../styles/payment-status.module.css'

const STATES = {
    success: {
        label: 'Paid',
        title: 'Payment successful',
        description: 'Your transaction has been confirmed and your registration is complete.',
        Icon: FiCheckCircle,
        primary: { href: '/profile', label: 'View my profile' },
        secondary: { href: '/events', label: 'Back to events' },
    },
    timeout: {
        label: 'Timed out',
        title: 'Verification timed out',
        description:
            'We did not hear back from the payment gateway in time. If money was deducted, your order will update automatically once verified, or your bank will refund it within 3–5 business days.',
        Icon: FiClock,
        primary: { href: '/profile', label: 'Check my profile' },
        secondary: { href: '/events', label: 'Back to events' },
    },
    cancelled: {
        label: 'Cancelled',
        title: 'Payment cancelled',
        description: 'The transaction was cancelled before it was completed. You have not been charged.',
        Icon: FiSlash,
        primary: { href: '/events', label: 'Back to events' },
        secondary: { href: '/profile', label: 'Go to my profile' },
    },
    failed: {
        label: 'Failed',
        title: 'Payment failed',
        description: 'Your payment could not be processed. No amount has been deducted.',
        Icon: FiXCircle,
        primary: { href: '/events', label: 'Try again' },
        secondary: { href: '/profile', label: 'Go to my profile' },
    },
}

const pick = (v) => (Array.isArray(v) ? v[0] : v)

function CopyButton({ value }) {
    const [copied, setCopied] = useState(false)
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
        } catch {
            /* clipboard unavailable */
        }
    }
    return (
        <button type="button" className={styles.copy} onClick={copy} aria-label="Copy reference">
            {copied ? <FiCheck size={14} aria-hidden="true" /> : <FiCopy size={14} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
    )
}

export default function PaymentStatusPage() {
    const router = useRouter()
    const q = router.query
    const ready = router.isReady

    const order = pick(q.order) || pick(q.merchTxnId) || pick(q.merch_txn_id)
    const success = pick(q.success)
    const status = pick(q.status)
    const error = pick(q.error)
    const message = pick(q.message)
    const booking = pick(q.booking)

    const amount = pick(q.amount) || pick(q.amount_paid)
    const eventName = pick(q.eventName) || pick(q.event_name)
    const teamName = pick(q.teamName) || pick(q.team_name)
    const merchTxnId = pick(q.merchTxnId) || pick(q.merch_txn_id)
    const atomTxnId = pick(q.atomTxnId) || pick(q.atom_txn_id)
    const paymentMode = pick(q.paymentMode) || pick(q.payment_mode)
    const confirmedAt = pick(q.confirmedAt) || pick(q.confirmed_at)

    const kind =
        success === 'true' || status === 'PAID'
            ? 'success'
            : status === 'TIMEOUT' || error === 'timeout'
            ? 'timeout'
            : status === 'CANCELLED'
            ? 'cancelled'
            : 'failed'

    const s = STATES[kind]
    const StatusIcon = s.Icon
    const description =
        message ||
        (booking && kind === 'success'
            ? 'Your payment went through. We are confirming your booking below.'
            : s.description)

    const detailRows = [
        { label: 'Status', value: status || s.label },
        eventName && { label: 'Event', value: eventName },
        teamName && { label: 'Team', value: teamName },
        amount && { label: 'Amount', value: `₹${amount}` },
        order && { label: 'Order ID', value: order, copy: order },
        merchTxnId &&
            merchTxnId !== order && {
                label: 'Transaction reference',
                value: merchTxnId,
                copy: merchTxnId,
            },
        atomTxnId && { label: 'Gateway reference', value: atomTxnId, copy: atomTxnId },
        paymentMode && { label: 'Payment mode', value: paymentMode },
        confirmedAt && {
            label: kind === 'success' ? 'Confirmed at' : 'Attempted at',
            value: confirmedAt,
        },
        error && { label: 'Reason', value: error },
        message && message !== description && { label: 'Details', value: message },
    ].filter(Boolean)

    return (
        <>
            <Head>
                <title>{s.title} | Anwesha 2027 · IIT Patna</title>
                <meta name="robots" content="noindex" />
                <link rel="icon" href="/favicon.ico" />
            </Head>

            <main className={`${styles.page} ${styles[kind]}`}>
                <Waves front="#14151f" className={styles.waves} />

                {!ready ? (
                    <div className={styles.waiting} role="status" aria-live="polite">
                        <FiLoader size={34} aria-hidden="true" />
                        <p>Checking your payment…</p>
                    </div>
                ) : (
                    <section
                        className={styles.ticket}
                        aria-labelledby="status-title"
                        role="status"
                        aria-live="polite"
                    >
                        <div className={styles.head}>
                            <img src="/home27/hero/layer-bird.webp" alt="" className={styles.bird} />
                            <span className={styles.icon}>
                                <StatusIcon size={26} aria-hidden="true" />
                            </span>
                            <h1 id="status-title">{s.title}</h1>
                            <p>{description}</p>
                        </div>

                        <div className={styles.body}>
                            <dl className={styles.details}>
                                {detailRows.map((row) => (
                                    <div key={row.label}>
                                        <dt>{row.label}</dt>
                                        <dd>
                                            <span>{row.value}</span>
                                            {row.copy && <CopyButton value={row.copy} />}
                                        </dd>
                                    </div>
                                ))}
                            </dl>

                            {booking ? (
                                <BookingTracker bookingId={booking} gatewayKind={kind} />
                            ) : (
                                <div className={styles.actions}>
                                    <Link href={s.primary.href} className={styles.primary}>
                                        <span>{s.primary.label}</span>
                                        <FiArrowRight size={17} aria-hidden="true" />
                                    </Link>
                                    <Link href={s.secondary.href} className={styles.secondary}>
                                        {s.secondary.label}
                                    </Link>
                                </div>
                            )}

                            {(kind === 'timeout' || kind === 'failed' || kind === 'cancelled') && (
                                <p className={styles.help}>
                                    {kind === 'timeout'
                                        ? 'Still not updated after 24 hours? Email '
                                        : kind === 'cancelled'
                                        ? 'Need help finishing your booking? Email '
                                        : 'Facing a technical glitch? Email '}
                                    <a href="mailto:dev.anweshaiitp@gmail.com">dev.anweshaiitp@gmail.com</a>
                                    {order ? ' with your Order ID.' : '.'}
                                </p>
                            )}
                        </div>
                    </section>
                )}
            </main>
        </>
    )
}
