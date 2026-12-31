import { Ban, CheckCircle2, Clock, Hourglass, PencilLine, XCircle } from 'lucide-react'
import { formatDateTime, formatINR } from '../../lib/fest'
import { SUPPORT_EMAIL, restartLink, successLink } from '../../lib/externalPayment'
import BookingTracker from '../Fest/BookingTracker'
import { GlassCard } from '../Fest/festive'
import { Button, ButtonLink, Panel, cx } from '../Fest/ui'

function IconTile({ icon: Icon, tone }) {
    return (
        <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', tone)} aria-hidden="true">
            <Icon size={24} />
        </span>
    )
}

function Facts({ items }) {
    const visible = items.filter((item) => item.value)
    if (visible.length === 0) return null
    return (
        <dl className="grid gap-3 sm:grid-cols-2">
            {visible.map((item) => (
                <div key={item.label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#a998b5]">{item.label}</dt>
                    <dd className={cx('mt-1 break-all text-sm font-semibold text-[#f3ecf7]', item.mono && 'font-mono')}>{item.value}</dd>
                </div>
            ))}
        </dl>
    )
}

export function VerificationPanel({ payment, held, editing, onEdit }) {
    return (
        <GlassCard as="section" aria-labelledby="verification-title" className="space-y-5 border-sky-400/30 p-5 sm:p-7">
            <div className="flex items-start gap-4">
                <IconTile icon={Hourglass} tone="bg-sky-500/15 text-sky-200 ring-sky-400/30" />
                <div className="min-w-0">
                    <h2 id="verification-title" className="font-display text-2xl text-[#f7f0fa]">
                        We are checking your payment
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#c3b5cd]">
                        Our team matches your payment ID with Razorpay and then confirms your booking. This page refreshes on its own. If something does not
                        match, we will email you and show the reason here.
                    </p>
                </div>
            </div>

            <Facts
                items={[
                    { label: 'Razorpay payment ID', value: payment.external_payment_id, mono: true },
                    { label: 'Submitted', value: formatDateTime(payment.submitted_at) },
                ]}
            />

            {held && (
                <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                    <Clock size={16} aria-hidden="true" />
                    Your booking stays held until {formatDateTime(held)}
                </p>
            )}

            {!editing && (
                <div className="flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#a998b5]">Entered the wrong payment ID or need to add a screenshot?</p>
                    <Button variant="secondary" size="sm" onClick={onEdit} className="self-start sm:self-auto">
                        <PencilLine size={14} aria-hidden="true" />
                        Correct the details
                    </Button>
                </div>
            )}
        </GlassCard>
    )
}

export function RejectedPanel({ payment }) {
    return (
        <GlassCard as="section" role="alert" aria-labelledby="rejected-title" className="space-y-4 border-red-400/40 p-5 sm:p-7">
            <div className="flex items-start gap-4">
                <IconTile icon={XCircle} tone="bg-red-500/15 text-red-200 ring-red-400/30" />
                <div className="min-w-0">
                    <h2 id="rejected-title" className="font-display text-2xl text-[#f7f0fa]">
                        We could not verify your payment
                    </h2>
                    <p className="mt-1 text-sm text-[#c3b5cd]">Reason from the Anwesha team</p>
                </div>
            </div>
            <blockquote className="whitespace-pre-line break-words rounded-xl border-l-4 border-red-400/70 bg-red-500/10 px-4 py-3 text-base font-semibold leading-relaxed text-red-50 sm:text-lg">
                {payment.rejection_reason || 'The payment details you submitted did not match a payment on Razorpay.'}
            </blockquote>
            <p className="text-sm leading-relaxed text-[#c3b5cd]">
                Check the details and submit them again below. If you have not paid yet, use the payment page first.
            </p>
        </GlassCard>
    )
}

export function PaidPanel({ payment, booking }) {
    const link = successLink(payment)
    return (
        <div className="space-y-6">
            <GlassCard as="section" aria-labelledby="paid-title" className="space-y-5 border-emerald-400/40 p-5 sm:p-7">
                <div className="flex items-start gap-4">
                    <IconTile icon={CheckCircle2} tone="bg-emerald-500/15 text-emerald-200 ring-emerald-400/30" />
                    <div className="min-w-0">
                        <h2 id="paid-title" className="font-display text-2xl text-emerald-100">
                            You&apos;re all set
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-[#c3b5cd]">We matched your payment with Razorpay. Thank you for paying.</p>
                    </div>
                </div>
                <Facts
                    items={[
                        { label: 'Amount paid', value: formatINR(payment.amount) },
                        { label: 'For', value: payment.label },
                        { label: 'Anwesha reference', value: payment.payment_id, mono: true },
                        { label: 'Razorpay payment ID', value: payment.external_payment_id, mono: true },
                        { label: 'Confirmed', value: formatDateTime(payment.verified_at) },
                    ]}
                />
                {!booking && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <ButtonLink href={link.href}>{link.label}</ButtonLink>
                        <ButtonLink href="/events" variant="secondary">
                            Explore events
                        </ButtonLink>
                    </div>
                )}
            </GlassCard>

            {booking && (
                <Panel>
                    <BookingTracker bookingId={booking.order_id} gatewayKind="success" />
                </Panel>
            )}
        </div>
    )
}

export function ClosedPanel({ payment }) {
    const restart = restartLink(payment)
    const failed = payment.payment_status === 'FAILED'
    return (
        <section
            aria-labelledby="closed-payment-title"
            className="overflow-hidden rounded-2xl border-2 border-[#14213d] bg-[#ffebd2] p-6 text-center text-[#14213d] shadow-[0_18px_36px_rgba(0,0,0,0.45)] sm:p-9"
        >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#14213d] text-[#ff8a2b]">
                <Ban size={26} aria-hidden="true" />
            </div>

            <span className="inline-flex items-center rounded-full bg-[#14213d]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#b02a12]">
                {failed ? 'Payment Failed' : 'Payment Cancelled'}
            </span>

            <h2
                id="closed-payment-title"
                className="mt-3 font-['Jaro',Impact,sans-serif] text-3xl font-normal text-[#14213d] sm:text-4xl"
            >
                {failed ? 'This payment did not go through' : 'This payment was cancelled'}
            </h2>

            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#4f5b70]">
                Do not pay using this link. Start a fresh checkout session to continue cleanly,
                or contact{' '}
                <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-semibold text-[#0a5561] underline decoration-[#0a5561]/40 underline-offset-4 hover:text-[#14213d]"
                >
                    {SUPPORT_EMAIL}
                </a>{' '}
                if money was already deducted.
            </p>

            {payment?.payment_id && (
                <div className="mx-auto mt-5 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-[#14213d]/15 bg-white/70 px-4 py-2.5 text-left">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#4f5b70]">
                        Reference ID
                    </span>
                    <span className="truncate font-mono text-xs font-bold text-[#14213d]">
                        {payment.payment_id}
                    </span>
                </div>
            )}

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink href={restart.href}>{restart.label}</ButtonLink>
                {restart.href !== '/profile' && (
                    <ButtonLink
                        href="/profile"
                        variant="ghost"
                        className="border-2 border-[#14213d] bg-white text-[#14213d] hover:bg-[#ffe1c2] hover:text-[#14213d]"
                    >
                        Go to my profile
                    </ButtonLink>
                )}
            </div>
        </section>
    )
}
