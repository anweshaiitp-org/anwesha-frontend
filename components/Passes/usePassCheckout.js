import { useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import { api, loginUrl } from '../../lib/api'
import { PASS_TIERS, STAY_VARIANTS, festErrorMessage, isBedGender } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import { UNDER_VERIFICATION_CODE, underReviewPaymentId } from '../../lib/externalPayment'
import { heldEntitlement } from '../../lib/useFestMe'
import useNow from '../Fest/useNow'

const CATALOG_REFRESH_CODES = ['ROOMS_FULL', 'ROOMS_BUSY', 'PASSES_CLOSED', 'ACCOMMODATION_CLOSED']
const ME_REFRESH_CODES = ['PASS_EXISTS', 'ACCOMMODATION_EXISTS', 'CHECKOUT_IN_PROGRESS', 'ACCOMMODATION_NEEDS_PASS', 'ORDER_EXPIRED', UNDER_VERIFICATION_CODE]

const pickQuery = (value, allowed) => {
    const candidate = Array.isArray(value) ? value[0] : value
    return allowed.includes(candidate) ? candidate : ''
}

export default function usePassCheckout({ fest, me, meLoading, reloadMe, basePath }) {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const [tier, setTier] = useState('')
    const [variant, setVariant] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [aadharOpen, setAadharOpen] = useState(false)
    const [confirmed, setConfirmed] = useState(null)
    const [payingId, setPayingId] = useState('')
    const [cancellingId, setCancellingId] = useState('')
    const prefilled = useRef(false)

    const { passes, stayVariants: variants, refresh: refreshCatalog, requireAadhar } = fest
    const heldPass = heldEntitlement(me?.entitlement?.pass)
    const heldStay = heldEntitlement(me?.entitlement?.accommodation)
    const bedGender = isBedGender(me?.profile?.gender) ? me.profile.gender : null
    const genderMissing = Boolean(me) && !bedGender

    const orders = me?.orders || []
    const openOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PENDING_PAYMENT')
    const processingOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PAID' && order.fulfillment_state !== 'DONE')
    const now = useNow(1000, Boolean(openOrder) && !openOrder.payment_review_id)
    const liveOpenOrder = openOrder && (openOrder.payment_review_id || Date.parse(openOrder.hold_expires_at || '') > now) ? openOrder : null

    const selectedPass = passes.find((pass) => pass.tier === tier) || null
    const selectedStay = variants.find((entry) => entry.variant === variant) || null
    const activeTier = selectedPass ? tier : ''
    const activeVariant = selectedStay ? variant : ''
    const stayUnlocked = Boolean(activeTier) || Boolean(heldPass)
    const estimate = Number(selectedPass?.price || 0) + Number(selectedStay?.price || 0)
    const canPurchase = passes.length > 0 || (Boolean(heldPass) && variants.length > 0)

    useEffect(() => {
        if (!router.isReady || prefilled.current) return
        prefilled.current = true
        const queryTier = pickQuery(router.query.tier, PASS_TIERS)
        const queryStay = pickQuery(router.query.stay, STAY_VARIANTS)
        if (queryTier) setTier(queryTier)
        if (queryStay) setVariant(queryStay)
    }, [router.isReady, router.query.tier, router.query.stay])

    useEffect(() => {
        if (!fest.loading && !stayUnlocked && variant) setVariant('')
    }, [fest.loading, stayUnlocked, variant])

    useEffect(() => {
        if (heldPass && tier) setTier('')
    }, [heldPass, tier])

    const callbackPath = () => {
        const params = new URLSearchParams()
        if (activeTier) params.set('tier', activeTier)
        if (activeVariant) params.set('stay', activeVariant)
        const search = params.toString()
        return `${basePath}${search ? `?${search}` : ''}#passes`
    }

    const stayDisabled = (entry) => {
        if (heldStay || !stayUnlocked || genderMissing || submitting) return true
        return Boolean(bedGender) && Number(entry.available?.[bedGender] || 0) <= 0
    }

    const handleError = (result) => {
        if (result.status === 401) {
            router.push(loginUrl(callbackPath()))
            return
        }
        if (result.code === 'AADHAR_REQUIRED') {
            setAadharOpen(true)
            return
        }
        if (CATALOG_REFRESH_CODES.includes(result.code)) refreshCatalog()
        if (ME_REFRESH_CODES.includes(result.code)) reloadMe()
        setError({ code: result.code, message: festErrorMessage(result), reviewPaymentId: underReviewPaymentId(result) })
    }

    const submitCheckout = async () => {
        setSubmitting(true)
        setError(null)
        const result = await api.post('/fest/checkout', {
            pass_tier: activeTier || undefined,
            accommodation_variant: activeVariant || undefined,
        })
        if (!result.ok) {
            setSubmitting(false)
            handleError(result)
            return
        }

        const { order, payment_required: paymentRequired, resumed } = result.data
        if (!paymentRequired) {
            setSubmitting(false)
            setConfirmed(order)
            setTier('')
            setVariant('')
            reloadMe()
            refreshCatalog()
            return
        }

        if (resumed) toast.info('Continuing your unfinished checkout for the same selection.')
        reloadMe()
        const payment = await payForOrder(order.order_id)
        setSubmitting(false)
        if (!payment.ok) handleError(payment)
    }

    const handleCheckout = async () => {
        setError(null)
        if (!auth?.isAuth) {
            router.push(loginUrl(callbackPath()))
            return
        }
        if (!activeTier && !activeVariant) {
            setError({ message: 'Choose a pass or a stay to continue.' })
            return
        }
        if (requireAadhar && me?.profile && !me.profile.aadhar_uploaded) {
            setAadharOpen(true)
            return
        }
        await submitCheckout()
    }

    const handleAadharUploaded = () => {
        setAadharOpen(false)
        toast.success('Aadhaar uploaded. Continuing to checkout…')
        reloadMe()
        submitCheckout()
    }

    const payOpenOrder = async (order) => {
        setError(null)
        setPayingId(order.order_id)
        const payment = await payForOrder(order.order_id)
        setPayingId('')
        if (!payment.ok) handleError(payment)
    }

    const cancelOpenOrder = async (order) => {
        setError(null)
        setCancellingId(order.order_id)
        const result = await api.post(`/fest/orders/${encodeURIComponent(order.order_id)}/cancel`)
        setCancellingId('')
        if (!result.ok) {
            handleError(result)
            return
        }
        toast.success('Checkout cancelled.')
        reloadMe()
        refreshCatalog()
    }

    return {
        isAuth: Boolean(auth?.isAuth),
        tier: activeTier,
        setTier,
        variant: activeVariant,
        setVariant,
        submitting,
        error,
        aadharOpen,
        closeAadhar: () => setAadharOpen(false),
        confirmed,
        payingId,
        cancellingId,
        heldPass,
        heldStay,
        bedGender,
        genderMissing,
        passes,
        variants,
        liveOpenOrder,
        processingOrder,
        now,
        stayUnlocked,
        selectedPass,
        selectedStay,
        estimate,
        canPurchase,
        checkoutDisabled: Boolean(auth?.isAuth) && ((!activeTier && !activeVariant) || meLoading),
        stayDisabled,
        handleCheckout,
        handleAadharUploaded,
        payOpenOrder,
        cancelOpenOrder,
    }
}
