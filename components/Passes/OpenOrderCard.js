import { Clock } from 'lucide-react'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { Button, Panel } from '../Fest/ui'
import { formatINR, timeLeft } from '../../lib/fest'

export default function OpenOrderCard({ order, now, paying, cancelling, onPay, onCancel }) {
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
