import { useEffect, useRef, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { describeDays, formatINR, passName, stayDescription, stayName } from '../../lib/fest'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { GlassCard, LiveBadge, SectionIntro, Skeleton } from '../Fest/festive'
import { Alert, Button, ButtonLink, cx } from '../Fest/ui'
import StayCards from '../Accommodation/StayCards'
import { ReviewLink } from '../ExternalPayment/ReviewNotice'
import PassOption from './PassOption'
import PassesTeaser from './PassesTeaser'
import StayOption, { NoStayOption } from './StayOption'

const summaryItems = (selectedPass, selectedStay) =>
    [
        selectedPass && {
            kind: 'PASS',
            label: `${passName(selectedPass.tier, selectedPass.label)} · ${describeDays(selectedPass.valid_days)}`,
            amount: selectedPass.price,
        },
        selectedStay && { kind: 'ACCOMMODATION', label: `${stayName(selectedStay.variant, selectedStay.label)} · all 3 days`, amount: selectedStay.price },
    ].filter(Boolean)

const checkoutLabel = (checkout) => {
    if (!checkout.isAuth) return 'Log in to buy'
    return checkout.estimate > 0 ? `Checkout · ${formatINR(checkout.estimate)}` : 'Checkout'
}

function Summary({ checkout, requireAadhar }) {
    const { selectedPass, selectedStay, estimate, submitting, checkoutDisabled, handleCheckout } = checkout
    return (
        <GlassCard className="p-5 sm:p-6">
            <h2 id="summary-title" className="flex items-center gap-2 font-display text-2xl text-[#f7f0fa]">
                <ShoppingBag size={20} className="text-[#e7c165]" aria-hidden="true" />
                Your selection
            </h2>
            {!selectedPass && !selectedStay ? (
                <p className="mt-3 text-sm text-[#a998b5]">Nothing selected yet. Pick a pass to get started.</p>
            ) : (
                <div className="mt-3">
                    <OrderBreakdown items={summaryItems(selectedPass, selectedStay)} totalAmount={estimate} />
                </div>
            )}
            <p className="mt-3 text-xs text-[#a998b5]">Prices are set by Anwesha. Our server confirms the final amount before payment.</p>
            <Button
                size="lg"
                className="mt-5 w-full"
                onClick={handleCheckout}
                loading={submitting}
                loadingLabel="Starting checkout…"
                disabled={checkoutDisabled}
            >
                {checkoutLabel(checkout)}
            </Button>
            {requireAadhar && <p className="mt-3 text-xs text-[#a998b5]">An Aadhaar card upload is required to buy a pass.</p>}
        </GlassCard>
    )
}

function MobileBar({ checkout, hidden }) {
    const { selectedPass, selectedStay, estimate, submitting, checkoutDisabled, handleCheckout } = checkout
    if (hidden || (!selectedPass && !selectedStay)) return null
    return (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-[rgba(231,193,101,0.3)] bg-[#1c1023]/95 px-4 py-3 shadow-[0_-12px_30px_rgba(0,0,0,0.5)] backdrop-blur-md lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="truncate text-xs text-[#c3b5cd]">
                        {[selectedPass && passName(selectedPass.tier, selectedPass.label), selectedStay && stayName(selectedStay.variant, selectedStay.label)]
                            .filter(Boolean)
                            .join(' + ')}
                    </p>
                    <p className="text-lg font-bold tabular-nums text-[#F2E279]">{formatINR(estimate)}</p>
                </div>
                <Button onClick={handleCheckout} loading={submitting} loadingLabel="Starting…" disabled={checkoutDisabled} className="shrink-0">
                    {checkout.isAuth ? 'Checkout' : 'Log in to buy'}
                </Button>
            </div>
        </div>
    )
}

function StayChooser({ checkout }) {
    const { heldStay, stayUnlocked, genderMissing, variants, variant, bedGender, submitting, setVariant, stayDisabled } = checkout
    return (
        <div className="space-y-3">
            {heldStay ? (
                <Alert tone="gold">You already have a {stayDescription(heldStay.variant, heldStay.label)} booked.</Alert>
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
    )
}

function StayPreview({ variants, stayOpen }) {
    return (
        <div className="space-y-4">
            <StayCards variants={variants} />
            <Alert tone="gold">
                {stayOpen
                    ? 'Stays are booked together with a fest pass. They unlock here as soon as passes go on sale.'
                    : 'Stay booking opens together with fest passes. Basic and Pro stays always cover all 3 days.'}
            </Alert>
        </div>
    )
}

function PurchaseSkeleton() {
    return (
        <div className="grid gap-4 md:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-80 w-full rounded-2xl" />
            ))}
        </div>
    )
}

export default function PassPurchase({ checkout, fest }) {
    const errorRef = useRef(null)
    const summaryRef = useRef(null)
    const [summaryReached, setSummaryReached] = useState(false)
    const { error, heldPass, passes, variants, tier, setTier, submitting, canPurchase } = checkout
    const purchasableStays = variants.length > 0 && (passes.length > 0 || Boolean(heldPass))

    useEffect(() => {
        if (!error || !errorRef.current) return
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        errorRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    }, [error])

    useEffect(() => {
        const node = summaryRef.current
        if (!node || typeof IntersectionObserver === 'undefined') return undefined
        const observer = new IntersectionObserver(([entry]) => {
            setSummaryReached(entry.isIntersecting || entry.boundingClientRect.top < 0)
        })
        observer.observe(node)
        return () => observer.disconnect()
    }, [canPurchase])

    return (
        <>
            <div className={cx('grid gap-10', canPurchase && 'lg:grid-cols-[minmax(0,1fr)_340px]')}>
                <div className="min-w-0 space-y-16">
                    <section id="passes" aria-labelledby="choose-pass" className="scroll-mt-28">
                        <SectionIntro
                            id="choose-pass"
                            eyebrow={canPurchase ? 'Step 1' : 'Fest passes'}
                            title="Choose your pass"
                            description="Every pass includes Day 3. Pick how many days you want."
                            action={fest.passesLive ? <LiveBadge label="On sale now" className="self-start text-[11px] sm:self-auto" /> : null}
                        />
                        {error && (
                            <div ref={errorRef} className="mb-6 scroll-mt-28">
                                <Alert
                                    tone={error.reviewPaymentId ? 'info' : 'danger'}
                                    title={
                                        error.reviewPaymentId
                                            ? 'Your payment is being verified'
                                            : error.code === 'ROOMS_FULL'
                                              ? 'Beds just ran out'
                                              : 'We could not complete your checkout'
                                    }
                                    action={
                                        error.reviewPaymentId ? (
                                            <ReviewLink paymentId={error.reviewPaymentId} />
                                        ) : error.code === 'GENDER_REQUIRED' ? (
                                            <ButtonLink href="/profile?edit=gender" variant="secondary" size="sm">
                                                Update gender
                                            </ButtonLink>
                                        ) : null
                                    }
                                >
                                    {error.message}
                                </Alert>
                            </div>
                        )}
                        {fest.loading ? (
                            <PurchaseSkeleton />
                        ) : heldPass ? (
                            <Alert tone="gold">You already have a fest pass. You can still add a stay below.</Alert>
                        ) : passes.length > 0 ? (
                            <div role="radiogroup" aria-labelledby="choose-pass" className="grid gap-4 md:grid-cols-3">
                                {passes.map((pass) => (
                                    <PassOption
                                        key={pass.tier}
                                        pass={pass}
                                        days={fest.festDays}
                                        name="pass-tier"
                                        selected={tier === pass.tier}
                                        disabled={submitting}
                                        onSelect={setTier}
                                    />
                                ))}
                            </div>
                        ) : (
                            <PassesTeaser dateRange={fest.dateRange} />
                        )}
                    </section>

                    <section id="stay" aria-labelledby="choose-stay" className="scroll-mt-28">
                        <SectionIntro
                            id="choose-stay"
                            eyebrow={canPurchase ? 'Step 2 · optional' : 'Campus stays'}
                            title="Add a campus stay"
                            description="On-campus beds for all 3 days at a flat price. Basic is a shared hall, Pro is a two-bed room, and both are separate for men and women."
                        />
                        {fest.loading ? (
                            <StayCards loading />
                        ) : purchasableStays ? (
                            <StayChooser checkout={checkout} />
                        ) : (
                            <StayPreview variants={variants} stayOpen={fest.stayOpen} />
                        )}
                    </section>
                </div>

                {canPurchase && (
                    <aside ref={summaryRef} className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="summary-title">
                        <Summary checkout={checkout} requireAadhar={fest.requireAadhar} />
                    </aside>
                )}
            </div>
            {canPurchase && <MobileBar checkout={checkout} hidden={summaryReached} />}
        </>
    )
}
