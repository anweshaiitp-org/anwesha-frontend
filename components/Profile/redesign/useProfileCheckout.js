import { useState } from 'react'
import { toast } from 'react-toastify'
import useNow from '../../Fest/useNow'
import usePassCheckout from '../../Passes/usePassCheckout'
import { api } from '../../../lib/api'
import { festErrorMessage } from '../../../lib/fest'
import { payForOrder } from '../../../lib/orderPayment'
import { underReviewPaymentId } from '../../../lib/externalPayment'

/** The shared pass checkout, plus what only the profile offers: paying or cancelling an unfinished booking. */
export default function useProfileCheckout({ fest, me, meLoading, reloadMe, basePath }) {
    const checkout = usePassCheckout({ fest, me, meLoading, reloadMe, basePath })
    const { liveOpenOrder, selectedPass, packagePrice, estimate } = checkout
    const now = useNow(1000, Boolean(liveOpenOrder) && !liveOpenOrder.payment_review_id)
    const [payingId, setPayingId] = useState('')
    const [cancellingId, setCancellingId] = useState('')
    const [orderError, setOrderError] = useState(null)

    const showError = (result) =>
        setOrderError({ message: festErrorMessage(result), reviewPaymentId: underReviewPaymentId(result) })

    const payOpenOrder = async (order) => {
        setOrderError(null)
        setPayingId(order.order_id)
        const payment = await payForOrder(order.order_id)
        setPayingId('')
        if (payment.ok) return
        showError(payment)
        reloadMe()
    }

    const cancelOpenOrder = async (order) => {
        setOrderError(null)
        setCancellingId(order.order_id)
        const result = await api.post(`/fest/orders/${encodeURIComponent(order.order_id)}/cancel`)
        setCancellingId('')
        if (result.ok) toast.success('Checkout cancelled.')
        else showError(result)
        reloadMe()
        fest.refresh()
    }

    return {
        ...checkout,
        now,
        payingId,
        cancellingId,
        payOpenOrder,
        cancelOpenOrder,
        error: orderError || checkout.error,
        total: selectedPass ? packagePrice ?? estimate : estimate,
        handleCheckout: () => {
            setOrderError(null)
            return checkout.handleCheckout()
        },
    }
}
