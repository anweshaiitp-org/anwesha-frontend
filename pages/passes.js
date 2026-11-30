import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { CalendarDays, CheckCircle2, Ticket } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import { api, loginUrl } from '../lib/api'
import {
    ENTITLEMENT_STATUS,
    PASS_TIERS,
    describeDays,
    festErrorMessage,
    formatDate,
    formatINR,
    isBedGender,
    passName,
    stayName,
} from '../lib/fest'
import { payForOrder } from '../lib/orderPayment'
import AadharUploadModal from '../components/Fest/AadharUploadModal'
import OrderBreakdown from '../components/Fest/OrderBreakdown'
import useNow from '../components/Fest/useNow'
import PassOption from '../components/Passes/PassOption'
import StayOption, { NoStayOption } from '../components/Passes/StayOption'
import OpenOrderCard from '../components/Passes/OpenOrderCard'
import { Alert, Badge, Button, ButtonLink, ErrorBlock, Eyebrow, LoadingBlock, PageShell, Panel, SectionHeading } from '../components/Fest/ui'

const HELD = ['ACTIVE', 'PAYMENT_DUE']
const CATALOG_REFRESH_CODES = ['ROOMS_FULL', 'ROOMS_BUSY', 'PASSES_CLOSED', 'ACCOMMODATION_CLOSED']
const ME_REFRESH_CODES = ['PASS_EXISTS', 'ACCOMMODATION_EXISTS', 'CHECKOUT_IN_PROGRESS', 'ACCOMMODATION_NEEDS_PASS', 'ORDER_EXPIRED']

function DaysStrip({ days }) {
    if (!days?.length) return null
    return (
        <ol className="grid gap-3 sm:grid-cols-3" aria-label="Fest days">
            {[...days]
                .sort((a, b) => a.day - b.day)
                .map((day) => (
                    <li key={day.day} className="flex items-center gap-3 rounded-2xl border border-[rgba(212,175,78,0.2)] bg-[#1c1023] px-4 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(212,175,78,0.12)] text-sm font-bold text-[#e7c165]">
                            D{day.day}
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">{day.label || `Day ${day.day}`}</span>
                            <span className="flex items-center gap-1 text-xs text-[#9c8aa8]">
                                <CalendarDays size={12} aria-hidden="true" />
                                {formatDate(day.opens_at) || 'Date to be announced'}
                                {Number(day.day) === 3 ? ' · Main pronite' : ''}
                            </span>
                        </span>
                    </li>
                ))}
        </ol>
    )
}

function HeldPassBanner({ pass, stay }) {
    const status = ENTITLEMENT_STATUS[pass.status] || { label: pass.status, tone: 'neutral' }
    return (
        <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[rgba(212,175,78,0.12)] text-[#e7c165]" aria-hidden="true">
                    <Ticket size={24} />
                </span>
                <div>
                    <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
                        You have the {passName(pass.tier, pass.label)}
                        <Badge tone={status.tone}>{status.label}</Badge>
                    </p>
                    <p className="text-sm text-[#c3b5cd]">
                        Valid for {describeDays(pass.valid_days)}
                        {stay ? ` · ${stayName(stay.variant, stay.label)} booked${stay.room_number ? ` (room ${stay.room_number})` : ''}` : ''}
                    </p>
                    {pass.status === 'PAYMENT_DUE' && (
                        <p className="mt-1 text-sm text-amber-200">Your contingent leader still has to pay. Entry is blocked until then.</p>
                    )}
                </div>
            </div>
            <ButtonLink href="/profile" variant="secondary">
                View in profile
            </ButtonLink>
        </Panel>
    )
}

function ComingSoon() {
    return (
        <Panel className="py-12 text-center">
            <Ticket size={36} className="mx-auto text-[#e7c165]" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-bold">Passes will be available soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#c3b5cd]">
                Fest pass sales have not opened yet. Check back shortly, we will announce the launch on our socials.
            </p>
        </Panel>
    )
}

export default function PassesPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)

    const [catalog, setCatalog] = useState(null)
    const [catalogLoading, setCatalogLoading] = useState(true)
    const [catalogError, setCatalogError] = useState('')
    const [me, setMe] = useState(null)
    const [meLoading, setMeLoading] = useState(false)
    const [tier, setTier] = useState('')
    const [variant, setVariant] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)
    const [aadharOpen, setAadharOpen] = useState(false)
    const [confirmed, setConfirmed] = useState(null)
    const [payingId, setPayingId] = useState('')
    const [cancellingId, setCancellingId] = useState('')

    const loadCatalog = useCallback(async () => {
        setCatalogError('')
        const result = await api.get('/fest/catalog', { auth: false })
        if (result.ok) setCatalog(result.data.catalog)
        else setCatalogError(result.message)
        setCatalogLoading(false)
    }, [])

    const loadMe = useCallback(async () => {
        if (!auth.isAuth || auth.mustChangePassword) {
            setMe(null)
            return
        }
        setMeLoading(true)
        const result = await api.get('/fest/me')
        if (result.ok) setMe(result.data)
        setMeLoading(false)
    }, [auth.isAuth, auth.mustChangePassword])

    useEffect(() => {
        loadCatalog()
    }, [loadCatalog])

    useEffect(() => {
        loadMe()
    }, [loadMe])

    const entitlement = me?.entitlement
    const heldPass = entitlement?.pass && HELD.includes(entitlement.pass.status) ? entitlement.pass : null
    const heldStay = entitlement?.accommodation && HELD.includes(entitlement.accommodation.status) ? entitlement.accommodation : null
    const bedGender = isBedGender(me?.profile?.gender) ? me.profile.gender : null
    const genderMissing = Boolean(me) && !bedGender

    const passes = useMemo(
        () => [...(catalog?.passes || [])].sort((a, b) => PASS_TIERS.indexOf(a.tier) - PASS_TIERS.indexOf(b.tier)),
        [catalog]
    )
    const variants = catalog?.accommodation?.on_sale ? catalog.accommodation.variants || [] : []
    const orders = me?.orders || []
    const openOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PENDING_PAYMENT')
    const processingOrder = orders.find((order) => order.channel === 'WEBSITE' && order.status === 'PAID' && order.fulfillment_state !== 'DONE')
    const now = useNow(1000, Boolean(openOrder))
    const liveOpenOrder = openOrder && Date.parse(openOrder.hold_expires_at || '') > now ? openOrder : null

    const stayUnlocked = Boolean(tier) || Boolean(heldPass)
    const selectedPass = passes.find((pass) => pass.tier === tier)
    const selectedStay = variants.find((entry) => entry.variant === variant)
    const estimate = Number(selectedPass?.price || 0) + Number(selectedStay?.price || 0)

    useEffect(() => {
        if (!stayUnlocked && variant) setVariant('')
    }, [stayUnlocked, variant])

    useEffect(() => {
        if (heldPass && tier) setTier('')
    }, [heldPass, tier])

    const stayDisabled = (entry) => {
        if (heldStay || !stayUnlocked || genderMissing || submitting) return true
        return Boolean(bedGender) && Number(entry.available?.[bedGender] || 0) <= 0
    }

    const handleError = (result) => {
        if (result.status === 401) {
            router.push(loginUrl('/passes'))
            return
        }
        if (result.code === 'AADHAR_REQUIRED') {
            setAadharOpen(true)
            return
        }
        if (CATALOG_REFRESH_CODES.includes(result.code)) loadCatalog()
        if (ME_REFRESH_CODES.includes(result.code)) loadMe()
        setError({ code: result.code, message: festErrorMessage(result) })
    }

    const submitCheckout = async () => {
        setSubmitting(true)
        setError(null)
        const result = await api.post('/fest/checkout', {
            pass_tier: tier || undefined,
            accommodation_variant: variant || undefined,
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
            loadMe()
            loadCatalog()
            return
        }

        if (resumed) toast.info('Continuing your unfinished checkout for the same selection.')
        loadMe()
        const payment = await payForOrder(order.order_id)
        setSubmitting(false)
        if (!payment.ok) handleError(payment)
    }

    const handleCheckout = async () => {
        setError(null)
        if (!auth.isAuth) {
            router.push(loginUrl('/passes'))
            return
        }
        if (!tier && !variant) {
            setError({ message: 'Choose a pass or a stay to continue.' })
            return
        }
        if (catalog?.require_aadhar_for_passes && me?.profile && !me.profile.aadhar_uploaded) {
            setAadharOpen(true)
            return
        }
        await submitCheckout()
    }

    const handleAadharUploaded = () => {
        setAadharOpen(false)
        setMe((current) => (current ? { ...current, profile: { ...current.profile, aadhar_uploaded: true } } : current))
        toast.success('Aadhaar uploaded. Continuing to checkout…')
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
        loadMe()
        loadCatalog()
    }

    const showPurchase = passes.length > 0 || (heldPass && variants.length > 0)

    return (
        <>
            <Head>
                <title>Fest Passes | Anwesha 2027</title>
                <meta name="description" content="Buy your Anwesha 2027 fest pass for 1, 2 or all 3 days at IIT Patna and add an on-campus stay." />
            </Head>
            <PageShell width="max-w-6xl">
                <header className="text-center">
                    <Eyebrow>Anwesha 2027 · IIT Patna</Eyebrow>
                    <h1 className="mt-4 font-serif text-4xl font-bold sm:text-5xl">Fest Passes</h1>
                    <p className="mx-auto mt-3 max-w-2xl text-sm text-[#c3b5cd] sm:text-base">
                        Pick the days you want to be at Anwesha. Travelling in? Add an on-campus stay that covers all three days.
                    </p>
                </header>

                {catalogLoading ? (
                    <LoadingBlock label="Loading passes…" />
                ) : catalogError ? (
                    <div className="mt-10">
                        <ErrorBlock title="Could not load passes" message={catalogError} onRetry={loadCatalog} />
                    </div>
                ) : (
                    <div className="mt-10 space-y-8">
                        <DaysStrip days={catalog.days} />

                        {heldPass && <HeldPassBanner pass={heldPass} stay={heldStay} />}

                        {processingOrder && !heldPass && (
                            <Alert tone="info" title="Your payment is being processed">
                                Booking {processingOrder.order_id} is paid. Your pass will appear in your profile within a few minutes.
                            </Alert>
                        )}

                        {liveOpenOrder && (
                            <OpenOrderCard
                                order={liveOpenOrder}
                                now={now}
                                paying={payingId === liveOpenOrder.order_id}
                                cancelling={cancellingId === liveOpenOrder.order_id}
                                onPay={() => payOpenOrder(liveOpenOrder)}
                                onCancel={() => cancelOpenOrder(liveOpenOrder)}
                            />
                        )}

                        {confirmed && (
                            <Panel className="border-emerald-400/40">
                                <p className="flex items-center gap-2 text-lg font-bold text-emerald-200">
                                    <CheckCircle2 size={22} aria-hidden="true" />
                                    You are all set
                                </p>
                                <p className="mt-1 text-sm text-[#c3b5cd]">Booking {confirmed.order_id} is confirmed. Your pass is in your profile.</p>
                                <div className="mt-4">
                                    <OrderBreakdown
                                        items={confirmed.items}
                                        grossAmount={confirmed.gross_amount}
                                        discountAmount={confirmed.discount_amount}
                                        totalAmount={confirmed.total_amount}
                                    />
                                </div>
                                <ButtonLink href="/profile" className="mt-4">
                                    Go to my profile
                                </ButtonLink>
                            </Panel>
                        )}

                        {error && (
                            <Alert
                                tone="danger"
                                title={error.code === 'ROOMS_FULL' ? 'Beds just ran out' : 'We could not complete your checkout'}
                                action={
                                    error.code === 'GENDER_REQUIRED' ? (
                                        <ButtonLink href="/profile?edit=gender" variant="secondary" size="sm">
                                            Update gender
                                        </ButtonLink>
                                    ) : null
                                }
                            >
                                {error.message}
                            </Alert>
                        )}

                        {!showPurchase ? (
                            !heldPass && <ComingSoon />
                        ) : (
                            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
                                <div className="space-y-10">
                                    <section aria-labelledby="choose-pass">
                                        <SectionHeading
                                            id="choose-pass"
                                            title="1. Choose your pass"
                                            description="Every pass includes the main pronite on Day 3."
                                        />
                                        {heldPass ? (
                                            <Alert tone="gold">You already have a fest pass. You can still add a stay below.</Alert>
                                        ) : (
                                            <div role="radiogroup" aria-labelledby="choose-pass" className="grid gap-4 md:grid-cols-3">
                                                {passes.map((pass) => (
                                                    <PassOption
                                                        key={pass.tier}
                                                        pass={pass}
                                                        days={catalog.days || []}
                                                        name="pass-tier"
                                                        selected={tier === pass.tier}
                                                        disabled={submitting}
                                                        onSelect={setTier}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </section>

                                    {variants.length > 0 && (
                                        <section aria-labelledby="choose-stay">
                                            <SectionHeading
                                                id="choose-stay"
                                                title="2. Add a stay (optional)"
                                                description="On-campus beds for all 3 days at a flat price. Beds are allotted separately for men and women."
                                            />
                                            <div className="space-y-3">
                                                {heldStay ? (
                                                    <Alert tone="gold">
                                                        You already have a {stayName(heldStay.variant, heldStay.label)} booked
                                                        {heldStay.room_number ? ` in room ${heldStay.room_number}` : ''}.
                                                    </Alert>
                                                ) : !stayUnlocked ? (
                                                    <Alert tone="info">Choose a pass first. A stay is booked together with a pass.</Alert>
                                                ) : genderMissing ? (
                                                    <Alert
                                                        tone="warning"
                                                        action={
                                                            <ButtonLink href="/profile?edit=gender" variant="secondary" size="sm">
                                                                Update profile
                                                            </ButtonLink>
                                                        }
                                                    >
                                                        Beds are allotted by gender. Set your gender to Male or Female in your profile to book a stay.
                                                    </Alert>
                                                ) : null}
                                                <div role="radiogroup" aria-labelledby="choose-stay" className="space-y-3">
                                                    <NoStayOption name="stay-variant" selected={!variant} disabled={Boolean(heldStay) || submitting} onSelect={setVariant} />
                                                    {variants.map((entry) => (
                                                        <StayOption
                                                            key={entry.variant}
                                                            variant={entry}
                                                            name="stay-variant"
                                                            gender={bedGender}
                                                            selected={variant === entry.variant}
                                                            disabled={stayDisabled(entry)}
                                                            onSelect={setVariant}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </section>
                                    )}
                                </div>

                                <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="summary-title">
                                    <Panel>
                                        <h2 id="summary-title" className="text-lg font-bold">Your selection</h2>
                                        {!selectedPass && !selectedStay ? (
                                            <p className="mt-3 text-sm text-[#9c8aa8]">Nothing selected yet.</p>
                                        ) : (
                                            <div className="mt-3">
                                                <OrderBreakdown
                                                    items={[
                                                        selectedPass && { kind: 'PASS', label: `${passName(selectedPass.tier, selectedPass.label)} · ${describeDays(selectedPass.valid_days)}`, amount: selectedPass.price },
                                                        selectedStay && { kind: 'ACCOMMODATION', label: `${stayName(selectedStay.variant, selectedStay.label)} · all 3 days`, amount: selectedStay.price },
                                                    ].filter(Boolean)}
                                                    totalAmount={estimate}
                                                />
                                            </div>
                                        )}
                                        <p className="mt-3 text-xs text-[#9c8aa8]">
                                            Prices are set by Anwesha. The final amount is confirmed by our server before payment.
                                        </p>
                                        <Button
                                            size="lg"
                                            className="mt-5 w-full"
                                            onClick={handleCheckout}
                                            loading={submitting}
                                            loadingLabel="Starting checkout…"
                                            disabled={auth.isAuth && ((!tier && !variant) || meLoading)}
                                        >
                                            {auth.isAuth ? (estimate > 0 ? `Checkout · ${formatINR(estimate)}` : 'Checkout') : 'Log in to buy'}
                                        </Button>
                                        {catalog.require_aadhar_for_passes && (
                                            <p className="mt-3 text-xs text-[#9c8aa8]">An Aadhaar card upload is required to buy a pass.</p>
                                        )}
                                    </Panel>
                                </aside>
                            </div>
                        )}
                    </div>
                )}
            </PageShell>

            <AadharUploadModal
                open={aadharOpen}
                onClose={() => setAadharOpen(false)}
                onUploaded={handleAadharUploaded}
                description="Passes need an Aadhaar card on file for entry verification. Upload it once and we will continue your checkout."
            />
        </>
    )
}
