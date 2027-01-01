import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { useReducedMotion } from 'framer-motion'
import { BedDouble, Music, UtensilsCrossed } from 'lucide-react'
import { FALLBACK_FEST_DATES, formatDateRange, formatINR } from '../../lib/fest'
import { bedMessage } from '../../lib/useFestCatalog'
import { Alert, Button, ButtonLink, ErrorBlock, Spinner } from '../Fest/ui'
import { ReviewLink } from '../ExternalPayment/ReviewNotice'
import useStageIn from './useStageIn'
import styles from './Passes.module.css'

const ERROR_TITLES = {
    ROOMS_FULL: 'Beds just ran out',
    COLLEGE_ID_REQUIRED: 'The upload page did not open',
    COLLEGE_ID_BLOCKED: 'ID upload is not open yet',
}

export function CheckoutError({ error, checkout }) {
    const ref = useRef(null)
    const reduce = useReducedMotion()

    useEffect(() => {
        ref.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    }, [error, reduce])

    let action = null
    if (error.reviewPaymentId) action = <ReviewLink paymentId={error.reviewPaymentId} />
    else if (error.code === 'GENDER_REQUIRED') action = <GenderLink />
    else if (error.code === 'COLLEGE_ID_REQUIRED') {
        action = (
            <Button variant="secondary" size="sm" onClick={checkout.uploadCollegeId} loading={checkout.openingIdUpload} loadingLabel="Opening…">
                Try again
            </Button>
        )
    } else if (error.code === 'COLLEGE_ID_BLOCKED') {
        action = (
            <ButtonLink href="/contact" variant="secondary" size="sm">
                Contact us
            </ButtonLink>
        )
    }

    return (
        <div ref={ref} className={styles.notice}>
            <Alert
                tone={error.reviewPaymentId ? 'info' : 'danger'}
                title={error.reviewPaymentId ? 'Your payment is being verified' : ERROR_TITLES[error.code] || 'We could not complete your checkout'}
                action={action}
            >
                {error.message}
            </Alert>
        </div>
    )
}

function GenderLink() {
    return (
        <ButtonLink href="/profile?edit=gender" variant="secondary" size="sm">
            Update profile
        </ButtonLink>
    )
}

export function PayButton({ checkout, label }) {
    const { isAuth, submitting, checkoutDisabled, handleCheckout } = checkout
    return (
        <button type="button" className={styles.pay} onClick={handleCheckout} disabled={checkoutDisabled || submitting} aria-busy={submitting || undefined}>
            {submitting && <Spinner />}
            {submitting ? 'Starting…' : isAuth ? label : 'Buy now'}
        </button>
    )
}

export function PackagePrice({ price, actualPrice, className }) {
    return (
        <p className={className}>
            {actualPrice > price && (
                <s>
                    <span className="sr-only">Earlier price </span>
                    {formatINR(actualPrice)}
                </s>
            )}{' '}
            <strong>{formatINR(price)}</strong>
        </p>
    )
}

/** What the visitor can do now: pay, or add the bed that is missing. */
function Action({ checkout }) {
    const { heldPass, heldStay, confirmed, selectedStay, packagePrice, pack } = checkout
    if (confirmed) return null
    if (heldPass) {
        if (heldStay || !selectedStay) {
            return (
                <Link href="/profile" className={styles.pay}>
                    View your pass
                </Link>
            )
        }
        return (
            <>
                <p className={styles.note}>You have your pass. Add accommodation for {formatINR(selectedStay.price)}.</p>
                <PayButton checkout={checkout} label="Add accommodation" />
            </>
        )
    }
    return (
        <>
            <PackagePrice price={packagePrice} actualPrice={pack?.actual_price} className={styles.fee} />
            <p className={styles.note}>{heldStay ? 'for the pass. Your accommodation is already booked.' : 'per person, everything included.'}{checkout.isAuth && ' You upload your ID after the payment.'}</p>
            <PayButton checkout={checkout} label="Go to payment" />
        </>
    )
}

/** The ticket with its stay, only while stays are live. Otherwise just the visitor's own booking, and the hero sells the pass. */
export default function PassPurchase({ checkout, fest, children }) {
    const failed = Boolean(fest.error) && !fest.catalog
    if (fest.stayLive) {
        return (
            <PackageSection checkout={checkout} fest={fest}>
                {children}
            </PackageSection>
        )
    }
    return (
        <div id="passes" className={styles.booking}>
            <div className={styles.inner}>
                <div className={styles.status}>{children}</div>
                {failed && <ErrorBlock title="Could not load the pass" message={fest.error} onRetry={fest.refresh} />}
                {checkout.error && <CheckoutError error={checkout.error} checkout={checkout} />}
            </div>
        </div>
    )
}

/** What is in the ticket and what it costs. */
function PackageSection({ checkout, fest, children }) {
    const sectionRef = useRef(null)
    const { error, heldStay, bedGender, variants } = checkout
    const dates = fest.dateRange || formatDateRange(FALLBACK_FEST_DATES[1], FALLBACK_FEST_DATES[3])
    const stay = heldStay ? null : variants[0]

    useStageIn(sectionRef, (tl) => {
        tl.from('[data-pack-lead]', { y: 28, autoAlpha: 0 }, 0)
            .from('[data-pack-item]', { x: 60, autoAlpha: 0, stagger: 0.12 }, 0.15)
    })

    const included = [
        { icon: Music, title: '3-Day Pronite Pass', text: 'Entry to all three Pronite nights. There is nothing more to pay for Pronite entry.' },
        {
            id: 'stay',
            icon: BedDouble,
            title: 'Three nights’ stay',
            text: 'A bed on the IIT Patna campus for all three nights. Beds are separate for men and women.',
            extra: stay && <span className={styles.beds}>{bedMessage(stay, bedGender)}</span>,
        },
        { icon: UtensilsCrossed, title: 'Food', text: 'Your food during the fest is part of the fee.' },
    ]

    return (
        <section ref={sectionRef} id="passes" aria-labelledby="passes-heading" className={styles.booth}>
            <div className={styles.night} aria-hidden="true" />
            <div className={styles.inner}>
                <div className={styles.status}>{children}</div>
                <div className={styles.pack}>
                    <div className={styles.packLead} data-pack-lead>
                        <h2 id="passes-heading" className={styles.heading}>
                            One pass. Everything in it.
                        </h2>
                        <p className={styles.packText}>
                            Three nights of Pronite, three nights’ stay and food. {dates}, IIT Patna.
                        </p>
                        <Action checkout={checkout} />
                    </div>
                    <ul className={styles.packList}>
                        {included.map(({ id, icon: Icon, title, text, extra }) => (
                            <li key={title} id={id} data-pack-item>
                                <Icon size={34} strokeWidth={1.7} aria-hidden="true" />
                                <div>
                                    <h3>{title}</h3>
                                    <p>{text}</p>
                                    {extra}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                {error && <CheckoutError error={error} checkout={checkout} />}
            </div>
        </section>
    )
}
