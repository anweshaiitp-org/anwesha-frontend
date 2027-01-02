import { useMemo, useState } from 'react'
import { Clock, Hourglass } from 'lucide-react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { ORDER_STATUS, festErrorMessage, formatDateTime, formatINR, timeLeft } from '../../lib/fest'
import { isUnderReview, underReviewPaymentId } from '../../lib/externalPayment'
import { payForOrder } from '../../lib/orderPayment'
import { ReviewLink } from '../ExternalPayment/ReviewNotice'
import ConfirmDialog from '../Fest/ConfirmDialog'
import OrderBreakdown from '../Fest/OrderBreakdown'
import useNow from '../Fest/useNow'
import { Badge, Button, EmptyState } from '../Fest/ui'
import Collapsible from '../ui/collapsible'

const METHOD_LABEL = {
    ONLINE: 'Paid online',
    OFFLINE: 'Paid at the desk',
    PREPAID: 'Prepaid',
    ZERO_AMOUNT: 'No payment needed',
}

const REVIEW_STATUS = { label: 'Under verification', tone: 'info' }

function OrderCard({ order, now, dueAt, onPay, onCancel, paying }) {
    const reviewing = isUnderReview(order)
    const status = reviewing ? REVIEW_STATUS : ORDER_STATUS[order.status] || { label: order.status, tone: 'neutral' }
    const remaining = order.status === 'PENDING_PAYMENT' && !reviewing ? timeLeft(order.hold_expires_at, now) : null
    const members = order.member_ids?.length || 0

    return (
        <li className="rounded-2xl border border-white/10 bg-[#241530] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm text-[#f3ecf7]">{order.order_id}</span>
                        <Badge tone={status.tone}>{status.label}</Badge>
                        {order.status === 'PAID' && order.fulfillment_state && order.fulfillment_state !== 'DONE' && (
                            <Badge tone={order.fulfillment_state === 'FAILED' ? 'danger' : 'info'}>
                                {order.fulfillment_state === 'FAILED' ? 'Needs attention' : 'Registering members'}
                            </Badge>
                        )}
                    </p>
                    <p className="mt-1 text-xs text-[#9c8aa8]">
                        {formatDateTime(order.created_at)} · {members} member{members === 1 ? '' : 's'}
                        {order.payment_method && order.status === 'PAID' ? ` · ${METHOD_LABEL[order.payment_method] || order.payment_method}` : ''}
                    </p>
                    {reviewing ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                            <Hourglass size={13} aria-hidden="true" />
                            Payment details submitted. The Anwesha team is verifying them.
                        </p>
                    ) : order.status === 'PENDING_PAYMENT' ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                            <Clock size={13} aria-hidden="true" />
                            {remaining ? `Beds and coupon held for ${remaining}` : 'Hold expired, refresh to update'}
                        </p>
                    ) : null}
                    {order.status === 'PAY_LATER' && (
                        <p className="mt-2 text-xs font-semibold text-sky-300">
                            Members are registered and their passes work at the gate on their valid days.{' '}
                            {dueAt ? `Settle the payment by ${formatDateTime(dueAt)}.` : 'Your college settles the payment with the fest team.'}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <p className="text-lg font-bold tabular-nums text-[#e7c165]">{formatINR(order.total_amount)}</p>
                    {reviewing && <ReviewLink paymentId={order.payment_review_id} />}
                    {!reviewing && (order.status === 'PAY_LATER' || (order.status === 'PENDING_PAYMENT' && remaining)) && (
                        <div className="flex gap-2">
                            {order.status === 'PENDING_PAYMENT' && (
                                <Button variant="ghost" size="sm" onClick={() => onCancel(order)} disabled={paying}>
                                    Cancel
                                </Button>
                            )}
                            <Button size="sm" onClick={() => onPay(order)} loading={paying} loadingLabel="Opening…">
                                {order.status === 'PAY_LATER' ? 'Pay now' : 'Pay'}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {order.refund_notes?.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-red-200">
                    {order.refund_notes.map((note) => (
                        <li key={note}>{note}</li>
                    ))}
                </ul>
            )}

            <Collapsible title="View items" className="mt-3 text-sm" triggerClassName="text-xs font-semibold text-[#e7c165]">
                <div className="mt-2">
                    <OrderBreakdown
                        items={order.items}
                        grossAmount={order.gross_amount}
                        discountAmount={order.discount_amount}
                        totalAmount={order.total_amount}
                        couponCode={order.coupon_code}
                    />
                </div>
            </Collapsible>
        </li>
    )
}

export default function OrdersList({ formId, orders, dueAt, reload }) {
    const [payingId, setPayingId] = useState('')
    const [cancelling, setCancelling] = useState(null)
    const [cancelBusy, setCancelBusy] = useState(false)

    const sorted = useMemo(() => [...orders].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))), [orders])
    const hasPending = sorted.some((order) => order.status === 'PENDING_PAYMENT' && !isUnderReview(order))
    const now = useNow(1000, hasPending)

    const pay = async (order) => {
        setPayingId(order.order_id)
        const result = await payForOrder(order.order_id)
        setPayingId('')
        if (!result.ok) {
            toast.error(result.message)
            if (result.code === 'ORDER_EXPIRED') reload()
        }
    }

    const confirmCancel = async () => {
        if (!cancelling) return
        setCancelBusy(true)
        const result = await api.post(`/portal/${encodeURIComponent(formId)}/orders/${encodeURIComponent(cancelling.order_id)}/cancel`)
        setCancelBusy(false)
        if (underReviewPaymentId(result)) {
            toast.info(result.message)
            setCancelling(null)
            reload()
            return
        }
        if (!result.ok) {
            toast.error(festErrorMessage(result))
            return
        }
        toast.success(result.data.message || 'Checkout cancelled.')
        setCancelling(null)
        reload()
    }

    if (sorted.length === 0) return <EmptyState title="No orders yet" description="Checkouts you create appear here with their payment status." />

    return (
        <>
            <ul className="space-y-3">
                {sorted.map((order) => (
                    <OrderCard
                        key={order.order_id}
                        order={order}
                        now={now}
                        dueAt={dueAt}
                        paying={payingId === order.order_id}
                        onPay={pay}
                        onCancel={setCancelling}
                    />
                ))}
            </ul>
            <ConfirmDialog
                open={Boolean(cancelling)}
                title="Cancel this checkout?"
                confirmLabel="Cancel checkout"
                busy={cancelBusy}
                onConfirm={confirmCancel}
                onCancel={() => setCancelling(null)}
            >
                The held beds and coupon are released and the {cancelling?.member_ids?.length || 0} member(s) go back to your draft list.
            </ConfirmDialog>
        </>
    )
}
