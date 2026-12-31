import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Tag, festStyles } from '../FestPage'
import { formatINR } from '../../lib/fest'
import { externalPaymentPath, isUnderReview } from '../../lib/externalPayment'
import { useMyWorkshops } from '../../lib/useWorkshops'
import {
    WORKSHOPS_PATH,
    isRegistrationActive,
    joinTitles,
    orderWorkshopTitles,
    safeExternalUrl,
    workshopDates,
} from '../../lib/workshops'
import styles from './ProfilePage.module.css'

const ID = 'my-workshops'

function Workshop({ registration }) {
    const active = isRegistrationActive(registration)
    const online = registration.mode === 'ONLINE'
    const link =
        active && online && registration.meeting?.live
            ? safeExternalUrl(registration.meeting.link)
            : null
    const about = [
        workshopDates(registration) || 'Dates to be announced',
        registration.duration_label,
        online ? 'online' : registration.venue || 'Place not fixed yet',
    ]
    const amount = Number(registration.amount)

    return (
        <li className={styles.early}>
            <div>
                <b>{registration.title}</b>
                <p>{about.filter(Boolean).join(', ')}</p>
            </div>
            <span>
                {link ? (
                    <a
                        className={festStyles.button}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Join the meeting
                    </a>
                ) : (
                    active &&
                    online && (
                        <p className={styles.soon}>
                            The join button appears here when the meeting opens.
                        </p>
                    )
                )}
                <Tag tone={link ? 'live' : 'ok'}>
                    {!active
                        ? 'Cancelled'
                        : link
                        ? 'On now'
                        : registration.status === 'PENDING'
                        ? 'Not confirmed yet'
                        : amount > 0
                        ? `${formatINR(amount)} paid`
                        : 'Free'}
                </Tag>
            </span>
        </li>
    )
}

/** Workshops this person joined. It asks again every minute, so the join button appears by itself. */
export default function Workshops() {
    const { registrations, orders, loading } = useMyWorkshops({ live: true })
    const sectionRef = useRef(null)
    const reviewing = orders.filter(isUnderReview)
    const visible = !loading && registrations.length + reviewing.length > 0

    // The links to #my-workshops arrive before this section exists
    useEffect(() => {
        if (visible && window.location.hash === `#${ID}`)
            sectionRef.current.scrollIntoView({ block: 'start' })
    }, [visible])

    if (!visible) return null
    return (
        <section
            id={ID}
            ref={sectionRef}
            className={styles.anchor}
            aria-labelledby="workshops-title"
        >
            <div className={festStyles.headrow}>
                <h2 id="workshops-title" className={festStyles.title}>
                    Your workshops
                </h2>
                <Link
                    className={`${festStyles.link} ${festStyles.light}`}
                    href={WORKSHOPS_PATH}
                >
                    See all workshops
                </Link>
            </div>
            <ul className={styles.others}>
                {reviewing.map((order) => (
                    <li key={order.order_id} className={styles.early}>
                        <div>
                            <b>
                                {joinTitles(orderWorkshopTitles(order)) ||
                                    'Workshop'}
                            </b>
                            <p>We are checking your payment.</p>
                        </div>
                        <Link
                            className={`${festStyles.link} ${festStyles.light}`}
                            href={externalPaymentPath(order.payment_review_id)}
                        >
                            See my payment
                        </Link>
                    </li>
                ))}
                {registrations.map((registration) => (
                    <Workshop
                        key={`${registration.workshop_id}-${
                            registration.order_id || ''
                        }`}
                        registration={registration}
                    />
                ))}
            </ul>
        </section>
    )
}
