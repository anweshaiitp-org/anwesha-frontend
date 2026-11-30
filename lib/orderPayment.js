import { startAtomPayment } from './atomPay'
import { getStoredToken } from './api'
import { festErrorMessage } from './fest'

export async function payForOrder(orderId) {
    const token = getStoredToken()
    try {
        await startAtomPayment({
            domain: 'ORDER',
            referenceId: orderId,
            authHeaders: token ? { Authorization: `Bearer ${token}` } : {},
        })
        return { ok: true }
    } catch (error) {
        const result = { code: error?.code || null, status: error?.status || 0, message: error?.message }
        return { ok: false, ...result, message: festErrorMessage(result, 'Could not open the payment gateway. Please try again.') }
    }
}
