import Router from 'next/router'
import { EXTERNAL_PROVIDER, UNDER_VERIFICATION_CODE, externalPaymentPath } from './externalPayment'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
const ATOM_SCRIPT_SRC = 'https://psa.atomtech.in/staticdata/ots/js/atomcheckout.js'

const loadAtomScript = () =>
    new Promise((resolve, reject) => {
        if (window.AtomPaynetz) {
            resolve()
            return
        }
        const script = document.createElement('script')
        script.src = ATOM_SCRIPT_SRC
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Failed to load payment gateway.'))
        document.body.appendChild(script)
    })

const listenForCancel = (orderId, booking) => {
    const handleCancel = async (event) => {
        if (event.data !== 'cancelTransaction' && event.data !== 'sessionTimeout') return
        window.removeEventListener('message', handleCancel)
        if (!orderId) return
        try {
            await fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ order_id: orderId, status: 'CANCELLED', action: 'cancel' }),
            })
        } catch (err) {
            console.error('Cancel notify error:', err)
        }
        const bookingParam = booking ? `&booking=${encodeURIComponent(booking)}` : ''
        window.location.href = `/payment-status?order=${encodeURIComponent(orderId)}&success=false&status=CANCELLED${bookingParam}`
    }
    window.addEventListener('message', handleCancel)
}

const externalPaymentId = (res, data) => {
    if (!data.payment_id) return null
    if (res.status === 409 && data.code === UNDER_VERIFICATION_CODE) return data.payment_id
    if (res.ok && data.success && data.provider === EXTERNAL_PROVIDER) return data.payment_id
    return null
}

const openExternalPayment = async (paymentId) => {
    const target = externalPaymentPath(paymentId)
    await Router.push(target).catch(() => window.location.assign(target))
    return { provider: EXTERNAL_PROVIDER, paymentId }
}

export async function startPayment({ domain, referenceId, teamId, authHeaders = {} }) {
    const payload = { domain, reference_id: referenceId }
    if (teamId) payload.team_id = teamId

    const res = await fetch(`${host}/payment/initiate`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))

    const externalId = externalPaymentId(res, data)
    if (externalId) return openExternalPayment(externalId)

    if (!res.ok || !data.success || !data.atomTokenId) {
        const error = new Error(data.message || 'Failed to initiate payment.')
        error.code = data.code || null
        error.status = res.status
        throw error
    }

    await loadAtomScript()
    listenForCancel(data.merchTxnId || data.orderId, domain === 'ORDER' ? referenceId : null)

    new window.AtomPaynetz(
        {
            atomTokenId: String(data.atomTokenId),
            merchId: String(data.merchId || '564719'),
            custEmail: data.custEmail || '',
            custMobile: data.custMobile || '',
            returnUrl: data.returnUrl || `${window.location.origin}/api/payment/verify`,
        },
        'prod'
    )
    return { provider: data.provider || 'ATOMPAY' }
}

export const startAtomPayment = startPayment
