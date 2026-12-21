import { useCallback, useEffect, useRef, useState } from 'react'
import { VERIFICATION_POLL_MS, fetchExternalPayment, paymentStage } from './externalPayment'

const EMPTY = { key: null, payment: null, booking: null, error: null }

export default function useExternalPayment(paymentId, enabled) {
    const [state, setState] = useState(EMPTY)
    const mounted = useRef(true)

    const load = useCallback(async () => {
        if (!enabled || !paymentId) return
        const result = await fetchExternalPayment(paymentId)
        if (!mounted.current || result.aborted) return
        setState((current) => {
            if (result.ok && result.data.payment) {
                return { key: paymentId, payment: result.data.payment, booking: result.data.booking || null, error: null }
            }
            if (current.key === paymentId && current.payment && result.status !== 404) return current
            return { key: paymentId, payment: null, booking: null, error: { status: result.status, code: result.code, message: result.message } }
        })
    }, [enabled, paymentId])

    useEffect(() => {
        mounted.current = true
        load()
        return () => {
            mounted.current = false
        }
    }, [load])

    const current = state.key === paymentId
    const payment = current ? state.payment : null
    const stage = paymentStage(payment)
    const polling = enabled && stage === 'submitted'

    useEffect(() => {
        if (!polling) return undefined
        const refreshIfVisible = () => {
            if (document.visibilityState === 'visible') load()
        }
        const timer = setInterval(refreshIfVisible, VERIFICATION_POLL_MS)
        document.addEventListener('visibilitychange', refreshIfVisible)
        return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', refreshIfVisible)
        }
    }, [polling, load])

    const apply = useCallback(
        (data) => {
            if (!data?.payment) return
            setState({ key: paymentId, payment: data.payment, booking: data.booking || null, error: null })
        },
        [paymentId]
    )

    const retry = useCallback(() => {
        setState(EMPTY)
        load()
    }, [load])

    return {
        payment,
        booking: current ? state.booking : null,
        error: current ? state.error : null,
        loading: !current,
        stage,
        reload: load,
        apply,
        retry,
    }
}
