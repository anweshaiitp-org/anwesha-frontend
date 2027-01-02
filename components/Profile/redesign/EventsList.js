import { memo, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Clock, MapPin, Users, Video } from 'lucide-react'
import Collapsible from '../../ui/collapsible'
import styles from '../../../styles/profile-redesign.module.css'
import { DEFAULT_POSTER } from '../../Events/eventsData'
import { ButtonLoader } from '../../Loader'
import { EventPosterArt } from './EventPosters'
import { EventThread } from './EventThread'
import { SectionBridge } from './SectionBridge'

function Poster({ item, index }) {
    const [failedUrl, setFailedUrl] = useState('')
    return (
        <div className={styles.poster}>
            {item.posterUrl && item.posterUrl !== DEFAULT_POSTER && failedUrl !== item.posterUrl ? (
                <img src={item.posterUrl} alt="" loading="lazy" onError={() => setFailedUrl(item.posterUrl)} />
            ) : (
                <EventPosterArt eventId={item.posterKey} title={item.title} index={index} />
            )}
        </div>
    )
}

function EventRow({ item, index, payingId, onPayItem }) {
    const paying = payingId === item.payKey
    return (
        <li className={styles.hanging}>
            <article className={styles.event}>
                <div className={styles.posterFrame}>
                    <Poster item={item} index={index} />
                    <span className={`${styles.tag} ${styles[`tag_${item.statusTone}`] || ''}`}>
                        {item.statusLabel}
                    </span>
                </div>

                <div className={styles.eventText}>
                    <h3 className={styles.eventName}>
                        {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
                    </h3>
                    <p className={styles.small}>
                        {item.kindLabel}
                        {item.teamName ? `, team ${item.teamName}` : ''}
                    </p>
                    <div className={styles.eventFacts}>
                        <span>
                            <CalendarDays size={17} aria-hidden="true" />
                            {item.schedule || 'Time to be announced'}
                        </span>
                        {item.durationLabel && (
                            <span>
                                <Clock size={17} aria-hidden="true" />
                                {item.durationLabel}
                            </span>
                        )}
                        {item.venue && (
                            <span>
                                <MapPin size={17} aria-hidden="true" />
                                {item.venue}
                            </span>
                        )}
                    </div>
                    {(item.description || item.members?.length > 0) && (
                        <Collapsible className={styles.more} title={item.members?.length > 0 ? 'Team and details' : 'About this event'}>
                            {item.description && <p>{item.description}</p>}
                            {item.members?.length > 0 && (
                                <p>
                                    <Users size={16} aria-hidden="true" className="mr-1.5 inline" />
                                    Members: {item.members.join(', ')}
                                </p>
                            )}
                        </Collapsible>
                    )}
                </div>

                <div className={styles.eventAside}>
                    {item.amountLabel && <span className={styles.amount}>{item.amountLabel}</span>}
                    {item.canPay && onPayItem && (
                        <button
                            type="button"
                            className={styles.btnPrimary}
                            disabled={paying}
                            onClick={() => onPayItem(item)}
                        >
                            <ButtonLoader loading={paying} label="Processing">
                                {item.payLabel || 'Pay now'}
                            </ButtonLoader>
                        </button>
                    )}
                    {item.meetingUrl && (
                        <a
                            href={item.meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.btnPrimary}
                        >
                            <Video size={17} aria-hidden="true" />
                            Join session
                        </a>
                    )}
                </div>
            </article>
        </li>
    )
}

export const EventsList = memo(function EventsList({
    items = [],
    loading = false,
    payingId = null,
    reviewNotices = null,
    failed = false,
    onPayItem,
}) {
    const ordered = [...items].sort((a, b) => Number(Boolean(b.canPay)) - Number(Boolean(a.canPay)))

    return (
        <section
            id="events"
            className={`${styles.chapter} ${styles.chapterEvents}`}
            data-chapter
            aria-labelledby="events-title"
        >
            <SectionBridge scene="record" front="#14151f" />
            <div className={styles.container} data-reveal>
                <div id="my-workshops" className={styles.anchor} />
                <div className={styles.sectionHead}>
                    <h2 id="events-title" className={styles.sectionTitle}>
                        My events
                    </h2>
                </div>

                {reviewNotices && <div className="mb-4">{reviewNotices}</div>}

                {ordered.length === 0 && (
                    <div className={styles.empty}>
                        <h3 className={styles.subTitle}>
                            {loading
                                ? 'Loading your registrations…'
                                : failed
                                ? 'We couldn’t load your registrations'
                                : 'You haven’t registered for anything yet'}
                        </h3>
                        {!loading && failed && (
                            <p className={styles.small}>Use “Refresh” in the pass section above to try again.</p>
                        )}
                        {!loading && !failed && (
                            <>
                                <p className={styles.small}>
                                    Explore cultural, technical and literary competitions, or join an online or
                                    on-campus workshop.
                                </p>
                                <div className={styles.actions}>
                                    <Link href="/events" className={styles.btnPrimary}>
                                        Browse events
                                    </Link>
                                    <Link href="/workshops" className={styles.btn}>
                                        Browse workshops
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
            {ordered.length > 0 && (
                <EventThread count={ordered.length} label="My events">
                    {ordered.map((item, index) => (
                        <EventRow key={item.id} item={item} index={index} payingId={payingId} onPayItem={onPayItem} />
                    ))}
                </EventThread>
            )}
        </section>
    )
})
