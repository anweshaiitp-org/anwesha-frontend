import { useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import { api, loginUrl } from '../../lib/api'
import { PASS_TIERS, festErrorMessage, isBedGender } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import { UNDER_VERIFICATION_CODE, underReviewPaymentId } from '../../lib/externalPayment'
import { heldEntitlement } from '../../lib/useFestMe'
import { useStillAhead } from '../Fest/HoldTime'

const CATALOG_REFRESH_CODES = ['ROOMS_FULL', 'ROOMS_BUSY', 'PASSES_CLOSED', 'ACCOMMODATION_CLOSED', 'TICKET_CHANGED']
const ME_REFRESH_CODES = ['PASS_EXISTS', 'ACCOMMODATION_EXISTS', 'CHECKOUT_IN_PROGRESS', 'ACCOMMODATION_NEEDS_PASS', 'ORDER_EXPIRED', UNDER_VERIFICATION_CODE]

const GENDER_ERROR = {
    code: 'GENDER_REQUIRED',
    message: 'Beds are separate for men and women. Set your gender to Male or Female in your profile, then come back to pay.',
}

const pickQuery = (value, allowed) => {
    const candidate = Array.isArray(value) ? value[0] : value
    return allowed.includes(candidate) ? candidate : ''
}

/** `onSignedOut` runs when someone who is not logged in wants to buy. Without it they go to the login page. */
export default function usePassCheckout({ fest, me, meLoading, reloadMe, basePath, onSignedOut }) {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const [tier, setTier] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [groupError, setGroupError] = useState(null)
    const [confirmed, setConfirmed] = useState(null)
    const [openingIdUpload, setOpeningIdUpload] = useState(false)
    const prefilled = useRef(false)

    const { passes, stayVariants: variants, refresh: refreshCatalog, pack, withStay } = fest
    const heldPass = heldEntitlement(me?.entitlement?.pass)
    const heldStay = heldEntitlement(me?.entitlement?.accommodation)
    const bedGender = isBedGender(me?.profile?.gender) ? me.profile.gender : null
    // IDs are uploaded after the payment
    const idPending = Boolean(heldPass) && ['REQUESTED', 'REJECTED'].includes(me?.profile?.id_card_status)
    const genderMissing = Boolean(me) && !bedGender

    const orders = me?.orders || []
    const openOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PENDING_PAYMENT')
    const processingOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PAID' && order.fulfillment_state !== 'DONE')
    const stillHeld = useStillAhead(openOrder?.hold_expires_at)
    const liveOpenOrder = openOrder && (openOrder.payment_review_id || stillHeld) ? openOrder : null

    // With one pass on sale there is nothing to choose, so it is picked already
    const selectedPass = heldPass || confirmed ? null : passes.find((pass) => pass.tier === tier) || passes[0] || null
    // While accommodation is on, it always goes with the pass. Someone who only holds a pass can still add it
    const selectedStay = (selectedPass || heldPass) && !heldStay && !confirmed ? variants[0] || null : null
    const activeTier = selectedPass?.tier || ''
    const activeVariant = selectedStay?.variant || ''
    const packageOpen = passes.length > 0 && (!withStay || variants.length > 0)
    // Whoever booked a bed with an event pays for the pass alone
    const passOnly = !withStay || Boolean(heldStay)
    const packagePrice = !packageOpen ? null : heldStay ? Number(passes[0].price || 0) : pack ? pack.price : Number(passes[0].price || 0) + Number(variants[0]?.price || 0)
    const stayUnlocked = Boolean(activeTier) || Boolean(heldPass)
    const estimate = Number(selectedPass?.price || 0) + Number(selectedStay?.price || 0)
    const canPurchase = passes.length > 0 || (Boolean(heldPass) && variants.length > 0)

    useEffect(() => {
        if (!router.isReady || prefilled.current) return
        prefilled.current = true
        const queryTier = pickQuery(router.query.tier, PASS_TIERS)
        if (queryTier) setTier(queryTier)
    }, [router.isReady, router.query.tier])

    useEffect(() => {
        if (heldPass && tier) setTier('')
    }, [heldPass, tier])

    const callbackPath = () => {
        const params = new URLSearchParams()
        if (activeTier) params.set('tier', activeTier)
        const search = params.toString()
        return `${basePath}${search ? `?${search}` : ''}#passes`
    }

    const stayDisabled = (entry) => {
        if (heldStay || !stayUnlocked || genderMissing || submitting) return true
        return Boolean(bedGender) && Number(entry.available?.[bedGender] || 0) <= 0
    }

    const handleError = (result, group = false) => {
        if (result.status === 401) {
            router.push(loginUrl(group ? `${basePath}#group` : callbackPath()))
            return
        }
        if (CATALOG_REFRESH_CODES.includes(result.code)) refreshCatalog()
        if (ME_REFRESH_CODES.includes(result.code)) reloadMe()
        const show = group ? setGroupError : setError
        show({ code: result.code, message: festErrorMessage(result), reviewPaymentId: underReviewPaymentId(result) })
    }

    const submitCheckout = async (path, body, group = false) => {
        setSubmitting(true)
        setError(null)
        setGroupError(null)
        const result = await api.post(path, body)
        if (!result.ok) {
            setSubmitting(false)
            handleError(result, group)
            return
        }

        const { order, payment_required: paymentRequired, resumed } = result.data
        if (!paymentRequired) {
            setSubmitting(false)
            setConfirmed(order)
            setTier('')
            reloadMe()
            refreshCatalog()
            return
        }

        if (resumed) toast.info('Continuing your unfinished checkout for the same selection.')
        reloadMe()
        const payment = await payForOrder(order.order_id)
        setSubmitting(false)
        if (!payment.ok) handleError(payment, group)
    }

    /** One payment for the signed-in person and these teammates. The backend works out the price. */
    const checkoutGroup = (teammates) => {
        if (withStay && genderMissing) {
            setGroupError(GENDER_ERROR)
            return undefined
        }
        return submitCheckout('/fest/group/checkout', { teammates, accommodation: withStay }, true)
    }

    const handleCheckout = async () => {
        setError(null)
        if (!auth?.isAuth) {
            if (onSignedOut && packageOpen) onSignedOut()
            else router.push(loginUrl(callbackPath()))
            return
        }
        if (passOnly ? !activeTier : !activeVariant) {
            setError({ message: 'Registration is not open right now. Please try again later.' })
            return
        }
        if (!passOnly && genderMissing) {
            setError(GENDER_ERROR)
            return
        }
        await submitCheckout('/fest/checkout', { pass_tier: activeTier || undefined, accommodation_variant: activeVariant || undefined })
    }

    // The college ID page needs a personal link, and the server decides who may upload now
    const uploadCollegeId = async () => {
        setOpeningIdUpload(true)
        const result = await api.get('/users/id-card/link')
        if (result.ok && result.data?.can_submit && result.data.link) {
            await router.push(result.data.link)
            return
        }
        setOpeningIdUpload(false)
        setError({
            code: result.ok ? 'COLLEGE_ID_BLOCKED' : 'COLLEGE_ID_REQUIRED',
            message: result.ok
                ? 'College ID upload is not open for your account yet. Contact us and we will open it for you.'
                : result.message || 'Could not open the upload page. Please try again.',
        })
    }

    return {
        isAuth: Boolean(auth?.isAuth),
        loginHref: loginUrl(callbackPath()),
        tier: activeTier,
        setTier,
        variant: activeVariant,
        submitting,
        error,
        groupError,
        confirmed,
        heldPass,
        heldStay,
        bedGender,
        genderMissing,
        idPending,
        pack,
        withStay,
        passes,
        variants,
        liveOpenOrder,
        processingOrder,
        stayUnlocked,
        selectedPass,
        selectedStay,
        estimate,
        packageOpen,
        packagePrice,
        canPurchase,
        openingIdUpload,
        uploadCollegeId,
        checkoutDisabled: Boolean(auth?.isAuth) && ((!activeTier && !activeVariant) || meLoading),
        stayDisabled,
        handleCheckout,
        checkoutGroup,
    }
}
