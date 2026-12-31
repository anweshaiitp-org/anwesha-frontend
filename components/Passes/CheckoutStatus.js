import { CheckCircle2, Ticket } from 'lucide-react'
import { ENTITLEMENT_STATUS, PAY_LATER_NOTE, describeDays, passName, stayDescription } from '../../lib/fest'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { GlassCard } from '../Fest/festive'
import { Alert, Badge, Button, ButtonLink } from '../Fest/ui'
import OpenOrderCard from './OpenOrderCard'
import styles from './Passes.module.css'

function HeldPassBanner({ pass, stay }) {
    const status = ENTITLEMENT_STATUS[pass.status] || { label: pass.status, tone: 'neutral' }
    return (
        <GlassCard className={`${styles.card} flex flex-col gap-4 border-emerald-400/30 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
            <div className="flex items-start gap-4">
                <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023]"
                    aria-hidden="true"
                >
                    <Ticket size={24} />
                </span>
                <div>
                    <p className="flex flex-wrap items-center gap-2 font-display text-xl text-[#f7f0fa]">
                        You have the {passName(pass.tier, pass.label)}
                        <Badge tone={status.tone}>{status.label}</Badge>
                    </p>
                    <p className="text-sm text-[#c3b5cd]">
                        Valid for {describeDays(pass.valid_days)}
                        {stay ? ` · ${stayDescription(stay.variant, stay.label)} booked` : ''}
                    </p>
                    {pass.status === 'PAYMENT_DUE' && <p className="mt-1 text-sm text-amber-200">{PAY_LATER_NOTE}</p>}
                </div>
            </div>
            <ButtonLink href="/profile" variant="secondary" className="shrink-0">
                Go to my profile
            </ButtonLink>
        </GlassCard>
    )
}

function ConfirmedPanel({ order }) {
    return (
        <GlassCard className={`${styles.card} border-emerald-400/40 p-5 sm:p-6`} role="status">
            <p className="flex items-center gap-2 font-display text-2xl text-emerald-200">
                <CheckCircle2 size={24} aria-hidden="true" />
                You are all set
            </p>
            <p className="mt-1 text-sm text-[#c3b5cd]">Booking {order.order_id} is confirmed. Your pass is in your profile. Next, upload your Aadhaar card and college ID so we can open your ticket.</p>
            <div className="mt-4">
                <OrderBreakdown items={order.items} grossAmount={order.gross_amount} discountAmount={order.discount_amount} totalAmount={order.total_amount} />
            </div>
            <ButtonLink href="/profile" className="mt-4">
                Go to my profile
            </ButtonLink>
        </GlassCard>
    )
}

export default function CheckoutStatus({ checkout }) {
    const { heldPass, heldStay, processingOrder, liveOpenOrder, confirmed, idPending } = checkout
    const showProcessing = processingOrder && !heldPass
    // An unpaid booking is not shown here: the buttons on this page continue it, and the profile can pay it.
    // One whose payment is being checked is, so nobody pays twice
    const reviewOrder = liveOpenOrder?.payment_review_id ? liveOpenOrder : null
    if (!heldPass && !showProcessing && !reviewOrder && !confirmed) return null

    return (
        <div className="space-y-4">
            {confirmed && <ConfirmedPanel order={confirmed} />}
            {heldPass && !confirmed && <HeldPassBanner pass={heldPass} stay={heldStay} />}
            {idPending && (
                <Alert
                    tone="warning"
                    title="One step left: upload your ID"
                    action={
                        <Button size="sm" onClick={checkout.uploadCollegeId} loading={checkout.openingIdUpload} loadingLabel="Opening…">
                            Upload Aadhaar and college ID
                        </Button>
                    }
                >
                    Your ticket opens once our team has checked your Aadhaar card and college ID.
                </Alert>
            )}
            {showProcessing && (
                <Alert tone="info" title="Your payment is being processed">
                    Booking {processingOrder.order_id} is paid. Your pass will appear in your profile within a few minutes.
                </Alert>
            )}
            {reviewOrder && <OpenOrderCard order={reviewOrder} />}
        </div>
    )
}
