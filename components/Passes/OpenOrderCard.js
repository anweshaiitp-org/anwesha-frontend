import { Clock, Hourglass } from 'lucide-react'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { Badge, Button, Panel } from '../Fest/ui'
import { ReviewLink } from '../ExternalPayment/ReviewNotice'
import { formatDateTime, formatINR, timeLeft } from '../../lib/fest'

function ReviewOrderCard({ order }) {
    return (
        <Panel className="border-sky-400/40" aria-labelledby={`order-${order.order_id}`}>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 id={`order-${order.order_id}`} className="flex flex-wrap items-center gap-2 text-lg font-bold">
                        Payment under verification
                        <Badge tone="info">
                            <Hourglass size={12} aria-hidden="true" />
                            Under review
                        </Badge>
                    </h2>
                    <p className="text-sm text-[#c3b5cd]">
                        We received your payment details for booking <span className="font-mono text-xs text-[#e9ddf0]">{order.order_id}</span>. The Anwesha team
                        is verifying them with Razorpay. Nothing else is needed from you for now.
                    </p>
                </div>
                {order.hold_expires_at && (
                    <p className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-sky-300">
                        <Clock size={16} aria-hidden="true" />
                        Held until {formatDateTime(order.hold_expires_at)}
                    </p>
                )}
            </div>

            <OrderBreakdown
                items={order.items}
                grossAmount={order.gross_amount}
                discountAmount={order.discount_amount}
                totalAmount={order.total_amount}
                couponCode={order.coupon_code}
            />

            <div className="mt-5 flex sm:justify-end">
                <ReviewLink paymentId={order.payment_review_id} label="View payment status" variant="primary" size="md" />
            </div>
        </Panel>
    )
}

export default function OpenOrderCard({ order, now, paying, cancelling, onPay, onCancel }) {
    if (order.payment_review_id) return <ReviewOrderCard order={order} />

    const remaining = timeLeft(order.hold_expires_at, now)

    return (
        <Panel className="border-amber-400/40" aria-labelledby={`order-${order.order_id}`}>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 id={`order-${order.order_id}`} className="text-lg font-bold">Finish your checkout</h2>
                    <p className="text-sm text-[#c3b5cd]">
                        Booking <span className="font-mono text-xs text-[#e9ddf0]">{order.order_id}</span> is waiting for payment.
                    </p>
                </div>
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300" aria-live="polite">
                    <Clock size={16} aria-hidden="true" />
                    {remaining ? `Held for ${remaining}` : 'Hold expired'}
                </p>
            </div>

            <OrderBreakdown
                items={order.items}
                grossAmount={order.gross_amount}
                discountAmount={order.discount_amount}
                totalAmount={order.total_amount}
                couponCode={order.coupon_code}
            />

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="ghost" onClick={onCancel} loading={cancelling} loadingLabel="Cancelling…" disabled={paying}>
                    Cancel checkout
                </Button>
                {remaining && (
                    <Button onClick={onPay} loading={paying} loadingLabel="Opening payment…" disabled={cancelling}>
                        Pay {formatINR(order.total_amount)}
                    </Button>
                )}
            </div>
        </Panel>
    )
}
