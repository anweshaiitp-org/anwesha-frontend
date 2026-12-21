import { CheckCircle2 } from 'lucide-react'
import { MY_WORKSHOPS_PATH, ONLINE_REGISTRATION_NOTE, isRegistrationActive, joinTitles, orderHasOnline, orderWorkshopTitles } from '../../lib/workshops'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { Alert, Button, ButtonLink, cx } from '../Fest/ui'
import { BODY_FONT, SUBTITLE_FONT, panelClass } from './theme'
import OpenOrderCard from '../Passes/OpenOrderCard'

function ConfirmedPanel({ order, onDismiss }) {
    const titles = joinTitles(orderWorkshopTitles(order))
    return (
        <div className={panelClass('border-[#F2E279]/60 p-5 sm:p-7')} role="status">
            <p className={cx(SUBTITLE_FONT, 'flex items-start gap-2 text-2xl text-white')}>
                <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-[#F2E279]" aria-hidden="true" />
                <span>{titles ? `You're registered for ${titles}` : "You're registered"}</span>
            </p>
            <p className={cx(BODY_FONT, 'mt-2 text-sm text-[#e6e2d8]')}>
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
        </div>
    )
}

function RegisteredBanner({ registrations }) {
    const titles = registrations.map((registration) => registration.title).filter(Boolean)
    return (
        <div className={panelClass('flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6')}>
            <div className="flex items-start gap-3">
                <CheckCircle2 size={22} className="mt-1 shrink-0 text-[#F2E279]" aria-hidden="true" />
                <div className="min-w-0">
                    <p className={cx(SUBTITLE_FONT, 'text-xl text-white')}>
                        {`You're registered for ${registrations.length} workshop${registrations.length === 1 ? '' : 's'}`}
                    </p>
                    {titles.length > 0 && <p className={cx(BODY_FONT, 'text-sm text-[#e6e2d8]')}>{joinTitles(titles)}</p>}
                </div>
            </div>
            <ButtonLink href={MY_WORKSHOPS_PATH} variant="secondary" className="shrink-0">
                Open My Workshops
            </ButtonLink>
        </div>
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
