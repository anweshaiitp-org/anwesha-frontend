import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import { api, loginUrl } from '../../lib/api'
import { festErrorMessage } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import { UNDER_VERIFICATION_CODE, underReviewPaymentId } from '../../lib/externalPayment'
import {
    DETAIL_FIELDS,
    EMPTY_DETAILS,
    WORKSHOPS_PATH,
    checkoutWorkshops,
    decodeSelections,
    encodeSelections,
    feeFor,
    isRegistrationActive,
    offeredModes,
    registrationPayload,
    resolveMode,
    validateDetails,
} from '../../lib/workshops'
import useNow from '../Fest/useNow'

const CATALOG_REFRESH_CODES = ['WORKSHOP_CLOSED', 'INVALID_SELECTION']
const ORDER_REFRESH_CODES = ['CHECKOUT_IN_PROGRESS', 'ORDER_EXPIRED', UNDER_VERIFICATION_CODE]

export default function useWorkshopRegistration({ catalog, mine }) {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const user = auth?.state?.user || null
    const isAuth = Boolean(auth?.isAuth)
    const [selections, setSelections] = useState([])
    const [values, setValues] = useState(EMPTY_DETAILS)
    const [errors, setErrors] = useState({})
    const [selectionError, setSelectionError] = useState('')
    const [serverError, setServerError] = useState(null)
    const [submitting, setSubmitting] = useState(false)
    const [confirmed, setConfirmed] = useState(null)
    const [payingId, setPayingId] = useState('')
    const [cancellingId, setCancellingId] = useState('')
    const submittingRef = useRef(false)
    const restored = useRef(false)
    const prefilled = useRef(false)

    const { workshops, selectionLimit, refresh: refreshCatalog } = catalog
    const { registrations, orders: workshopOrders, reload: reloadMine } = mine

    const byId = useMemo(() => new Map(workshops.map((workshop) => [workshop.workshop_id, workshop])), [workshops])

    const registeredModes = useMemo(
        () => new Map(registrations.filter(isRegistrationActive).map((registration) => [registration.workshop_id, registration.mode])),
        [registrations]
    )

    const isSelectable = useCallback(
        (workshop) => Boolean(workshop?.registration_open) && !registeredModes.has(workshop.workshop_id) && offeredModes(workshop).length > 0,
        [registeredModes]
    )

    const activeSelections = useMemo(
        () =>
            selections
                .filter((entry) => isSelectable(byId.get(entry.workshop_id)))
                .slice(0, selectionLimit)
                .map((entry) => ({ workshop_id: entry.workshop_id, mode: resolveMode(byId.get(entry.workshop_id), entry.mode) })),
        [selections, isSelectable, byId, selectionLimit]
    )

    const lineItems = useMemo(
        () =>
            activeSelections.map((entry) => {
                const workshop = byId.get(entry.workshop_id)
                return { workshop, mode: entry.mode, amount: entry.mode ? feeFor(workshop, entry.mode) : 0 }
            }),
        [activeSelections, byId]
    )

    const total = lineItems.reduce((sum, item) => sum + item.amount, 0)
    const missingMode = lineItems.find((item) => !item.mode) || null
    const limitReached = activeSelections.length >= selectionLimit

    const openOrder = workshopOrders.find((order) => order.status === 'PENDING_PAYMENT') || null
    const processingOrder = workshopOrders.find((order) => order.status === 'PAID' && order.fulfillment_state !== 'DONE') || null
    const now = useNow(1000, Boolean(openOrder) && !openOrder.payment_review_id)
    const liveOpenOrder = openOrder && (openOrder.payment_review_id || Date.parse(openOrder.hold_expires_at || '') > now) ? openOrder : null

    useEffect(() => {
        if (!router.isReady || restored.current) return
        restored.current = true
        const fromQuery = decodeSelections(router.query.select)
        if (fromQuery.length) setSelections(fromQuery)
    }, [router.isReady, router.query.select])

    useEffect(() => {
        if (!user || prefilled.current) return
        prefilled.current = true
        setValues((current) => ({
            ...current,
            full_name: current.full_name || user.full_name || '',
            phone_number: current.phone_number || (user.phone_number ? String(user.phone_number) : ''),
            college_name: current.college_name || user.collage_name || user.college_name || '',
        }))
    }, [user])

    const stateOf = (workshop) => {
        if (registeredModes.has(workshop.workshop_id)) return 'registered'
        if (!workshop.registration_open || offeredModes(workshop).length === 0) return 'closed'
        if (limitReached && !activeSelections.some((entry) => entry.workshop_id === workshop.workshop_id)) return 'full'
        return 'open'
    }

    const selectionFor = (workshopId) => activeSelections.find((entry) => entry.workshop_id === workshopId) || null

    const clearFeedback = () => {
        setSelectionError('')
        setServerError(null)
    }

    const upsert = (workshop, mode) => {
        setSelections((current) => {
            const live = current.filter((entry) => isSelectable(byId.get(entry.workshop_id))).slice(0, selectionLimit)
            if (live.some((entry) => entry.workshop_id === workshop.workshop_id)) {
                return live.map((entry) => (entry.workshop_id === workshop.workshop_id ? { ...entry, mode } : entry))
            }
            if (live.length >= selectionLimit) return live
            return [...live, { workshop_id: workshop.workshop_id, mode }]
        })
    }

    const pick = (workshop, mode) => {
        if (!isSelectable(workshop)) return
        clearFeedback()
        upsert(workshop, mode)
    }

    const remove = (workshopId) => {
        clearFeedback()
        setSelections((current) => current.filter((entry) => entry.workshop_id !== workshopId))
    }

    const toggle = (workshop) => {
        if (selectionFor(workshop.workshop_id)) {
            remove(workshop.workshop_id)
            return
        }
        if (!isSelectable(workshop) || limitReached) return
        clearFeedback()
        const mode = resolveMode(workshop, '')
        upsert(workshop, mode)
        if (!mode && typeof window !== 'undefined') {
            window.requestAnimationFrame(() => document.getElementById(`mode-${workshop.workshop_id}-${offeredModes(workshop)[0]}`)?.focus())
        }
    }

    const setField = (field, value) => {
        setValues((current) => ({ ...current, [field]: value }))
        setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
        if (serverError) setServerError(null)
    }

    const callbackPath = () => {
        const encoded = encodeSelections(activeSelections)
        return `${WORKSHOPS_PATH}${encoded ? `?select=${encodeURIComponent(encoded)}` : ''}#register`
    }

    const goToLogin = () => router.push(loginUrl(callbackPath()))

    const handleError = (result) => {
        if (result.status === 401) {
            goToLogin()
            return
        }
        if (result.code === 'ALREADY_REGISTERED') {
            const ids = Array.isArray(result.details?.workshop_ids) ? result.details.workshop_ids : []
            if (ids.length) setSelections((current) => current.filter((entry) => !ids.includes(entry.workshop_id)))
            reloadMine()
        }
        if (CATALOG_REFRESH_CODES.includes(result.code)) refreshCatalog()
        if (ORDER_REFRESH_CODES.includes(result.code)) reloadMine()
        setServerError({ code: result.code || null, message: result.message || festErrorMessage(result), reviewPaymentId: underReviewPaymentId(result) })
    }

    const finishSubmit = () => {
        submittingRef.current = false
        setSubmitting(false)
    }

    const submit = async (event) => {
        event?.preventDefault()
        if (submittingRef.current) return
        clearFeedback()
        if (!isAuth) {
            goToLogin()
            return
        }
        if (activeSelections.length === 0) {
            setSelectionError('Choose at least one workshop to register.')
            return
        }
        if (missingMode) {
            setSelectionError(`Choose online or offline for ${missingMode.workshop.title}.`)
            document.getElementById(`summary-mode-${missingMode.workshop.workshop_id}-${offeredModes(missingMode.workshop)[0]}`)?.focus()
            return
        }
        const found = validateDetails(values)
        setErrors(found)
        const first = DETAIL_FIELDS.find((field) => found[field])
        if (first) {
            document.getElementById(`ws-${first}`)?.focus()
            return
        }

        submittingRef.current = true
        setSubmitting(true)
        const result = await checkoutWorkshops(registrationPayload(activeSelections, values))
        if (!result.ok) {
            finishSubmit()
            handleError(result)
            return
        }

        const { order, payment_required: paymentRequired, resumed } = result.data || {}
        if (!order?.order_id) {
            finishSubmit()
            setServerError({ code: null, message: 'We could not start your registration. Please try again.' })
            return
        }
        if (!paymentRequired) {
            finishSubmit()
            setConfirmed(order)
            setSelections([])
            reloadMine()
            return
        }

        if (resumed) toast.info('Continuing your unfinished checkout for the same selection.')
        reloadMine()
        const payment = await payForOrder(order.order_id)
        finishSubmit()
        if (!payment.ok) handleError(payment)
    }

    const payOpenOrder = async (order) => {
        clearFeedback()
        setPayingId(order.order_id)
        const payment = await payForOrder(order.order_id)
        setPayingId('')
        if (!payment.ok) handleError(payment)
    }

    const cancelOpenOrder = async (order) => {
        clearFeedback()
        setCancellingId(order.order_id)
        const result = await api.post(`/fest/orders/${encodeURIComponent(order.order_id)}/cancel`)
        setCancellingId('')
        if (!result.ok) {
            handleError(result)
            return
        }
        toast.success('Checkout cancelled.')
        reloadMine()
    }

    return {
        isAuth,
        user,
        email: user?.email_id || '',
        workshops,
        selectionLimit,
        selections: activeSelections,
        lineItems,
        total,
        missingMode,
        limitReached,
        registeredModes,
        values,
        errors,
        selectionError,
        serverError,
        submitting,
        confirmed,
        dismissConfirmed: () => setConfirmed(null),
        liveOpenOrder,
        processingOrder,
        now,
        payingId,
        cancellingId,
        stateOf,
        selectionFor,
        pick,
        toggle,
        remove,
        setField,
        submit,
        goToLogin,
        payOpenOrder,
        cancelOpenOrder,
    }
}
