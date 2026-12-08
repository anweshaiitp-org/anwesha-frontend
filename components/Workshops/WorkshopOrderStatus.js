import { CheckCircle2, GraduationCap } from 'lucide-react'
import { MY_WORKSHOPS_PATH, ONLINE_REGISTRATION_NOTE, isRegistrationActive, joinTitles, orderHasOnline, orderWorkshopTitles } from '../../lib/workshops'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { GlassCard } from '../Fest/festive'
import { Alert, Button, ButtonLink } from '../Fest/ui'
import OpenOrderCard from '../Passes/OpenOrderCard'

function ConfirmedPanel({ order, onDismiss }) {
    const titles = joinTitles(orderWorkshopTitles(order))
    return (
        <GlassCard className="border-emerald-400/40 p-5 sm:p-6" role="status">
            <p className="flex items-start gap-2 font-display text-2xl text-emerald-200">
                <CheckCircle2 size={24} className="mt-1 shrink-0" aria-hidden="true" />
                <span>{titles ? `You're registered for ${titles}` : "You're registered"}</span>
            </p>
            <p className="mt-2 text-sm text-[#c3b5cd]">
                {orderHasOnline(order) ? ONLINE_REGISTRATION_NOTE : 'Your workshop details are on your profile under My Workshops.'}
            </p>
            <div className="mt-4">
                <OrderBreakdown items={order.items} grossAmount={order.gross_amount} discountAmount={order.discount_amount} totalAmount={order.total_amount} />
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={MY_WORKSHOPS_PATH}>Go to My Workshops</ButtonLink>
                <Button variant="ghost" onClick={onDismiss}>
                    Browse more workshops
                </Button>
            </div>
        </GlassCard>
    )
}

function RegisteredBanner({ registrations }) {
    const titles = registrations.map((registration) => registration.title).filter(Boolean)
    return (
        <GlassCard className="flex flex-col gap-4 border-emerald-400/30 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023]" aria-hidden="true">
                    <GraduationCap size={24} />
                </span>
                <div className="min-w-0">
                    <p className="font-display text-xl text-[#f7f0fa]">
                        {`You're registered for ${registrations.length} workshop${registrations.length === 1 ? '' : 's'}`}
                    </p>
                    {titles.length > 0 && <p className="text-sm text-[#c3b5cd]">{joinTitles(titles)}</p>}
                </div>
            </div>
            <ButtonLink href={MY_WORKSHOPS_PATH} variant="secondary" className="shrink-0">
                Open My Workshops
            </ButtonLink>
        </GlassCard>
    )
}

export default function WorkshopOrderStatus({ registration, registrations }) {
    const { confirmed, dismissConfirmed, processingOrder, liveOpenOrder, now, payingId, cancellingId, payOpenOrder, cancelOpenOrder } = registration
    const active = registrations.filter(isRegistrationActive)
    if (!confirmed && !processingOrder && !liveOpenOrder && active.length === 0) return null

    return (
        <div id="workshop-checkout" className="scroll-mt-28 space-y-4">
            {confirmed && <ConfirmedPanel order={confirmed} onDismiss={dismissConfirmed} />}
            {!confirmed && active.length > 0 && <RegisteredBanner registrations={active} />}
            {processingOrder && (
                <Alert tone="info" title="Your payment is being processed">
                    Booking {processingOrder.order_id} is paid. Your workshop registration will appear in My Workshops within a few minutes.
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
