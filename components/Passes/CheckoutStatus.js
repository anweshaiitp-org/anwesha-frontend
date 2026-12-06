import { CheckCircle2, Ticket } from 'lucide-react'
import { ENTITLEMENT_STATUS, PAY_LATER_NOTE, describeDays, passName, stayDescription } from '../../lib/fest'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { GlassCard } from '../Fest/festive'
import { Alert, Badge, ButtonLink } from '../Fest/ui'
import OpenOrderCard from './OpenOrderCard'

function HeldPassBanner({ pass, stay }) {
    const status = ENTITLEMENT_STATUS[pass.status] || { label: pass.status, tone: 'neutral' }
    return (
        <GlassCard className="flex flex-col gap-4 border-emerald-400/30 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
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
                Show my pass QR
            </ButtonLink>
        </GlassCard>
    )
}

function ConfirmedPanel({ order }) {
    return (
        <GlassCard className="border-emerald-400/40 p-5 sm:p-6" role="status">
            <p className="flex items-center gap-2 font-display text-2xl text-emerald-200">
                <CheckCircle2 size={24} aria-hidden="true" />
                You are all set
            </p>
            <p className="mt-1 text-sm text-[#c3b5cd]">Booking {order.order_id} is confirmed. Your pass is in your profile.</p>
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
    const { heldPass, heldStay, processingOrder, liveOpenOrder, confirmed, now, payingId, cancellingId, payOpenOrder, cancelOpenOrder } = checkout
    const showProcessing = processingOrder && !heldPass
    if (!heldPass && !showProcessing && !liveOpenOrder && !confirmed) return null

    return (
        <div className="space-y-4">
            {confirmed && <ConfirmedPanel order={confirmed} />}
            {heldPass && !confirmed && <HeldPassBanner pass={heldPass} stay={heldStay} />}
            {showProcessing && (
                <Alert tone="info" title="Your payment is being processed">
                    Booking {processingOrder.order_id} is paid. Your pass will appear in your profile within a few minutes.
                </Alert>
            )}
            {liveOpenOrder && (
                <OpenOrderCard
                    order={liveOpenOrder}
                    now={now}
                    paying={payingId === liveOpenOrder.order_id}
                    cancelling={cancellingId === liveOpenOrder.order_id}
                    onPay={() => payOpenOrder(liveOpenOrder)}
                    onCancel={() => cancelOpenOrder(liveOpenOrder)}
                />
            )}
        </div>
    )
}
