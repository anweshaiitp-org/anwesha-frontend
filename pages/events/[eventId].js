import React, { useEffect, useState, useContext } from 'react'
import { FiCheckCircle } from 'react-icons/fi'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Link from 'next/link'
import { AuthContext } from '../../components/authContext'
import { soloEventRegistrationNew } from '../../components/Event Registration/soloEventRegistration'
import { useStayQuestion } from '../../components/Event Registration/eventStay'
import { ToastContainer, toast } from 'react-toastify'
import { ArrowLeft, CalendarDays, Clock, FileText, MapPin, Phone, PlayCircle, Trophy, Users } from 'lucide-react'
import Loader, { ButtonLoader } from '../../components/Loader'
import styles from '../../styles/event-details.module.css'
import SubEventCard from '../../components/Fest/SubEventCard'
import useAadharRetry from '../../components/Fest/useAadharRetry'
import {
    DEFAULT_POSTER,
    isAbsolutePosterUrl,
    isLocalAssetPath,
    makePosterUrl as resolvePosterUrl,
} from '../../components/Events/eventsData'
import Seo from '../../components/Seo'
import { eventPath, matchesEventAddress } from '../../lib/eventAddress'
import { cacheFor, getPublishedEvent, getPublishedEvents, isPageChange } from '../../lib/serverEvents'
import { OG_IMAGE } from '../../lib/site'
import { eventStructuredData } from '../../lib/structuredData'

const IST = { timeZone: 'Asia/Kolkata' }

// Node and browsers disagree on this space, which would make React draw the page again
const plainSpaces = (text) => text.replace(/[\u202f\u00a0]/g, ' ')

const formatDay = (date) =>
    date.toLocaleDateString('en-IN', { ...IST, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

const formatTime = (date) =>
    plainSpaces(date.toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', minute: '2-digit' }))

/** An event's text without HTML, cut at a word for search results. */
const summaryOf = (text, max = 155) => {
    const clean = String(text || '')
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/\\n/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim()
    if (clean.length <= max) return clean
    return `${clean.slice(0, max).replace(/\s+\S*$/, '').replace(/[\s,.;:!?-]+$/, '')}…`
}

const getSchedule = (start, end) => {
    const startDate = start ? new Date(start) : null
    if (!startDate || Number.isNaN(startDate.getTime())) return null
    const endDate = end ? new Date(end) : null
    if (!endDate || Number.isNaN(endDate.getTime())) {
        return { date: formatDay(startDate), time: formatTime(startDate) }
    }
    if (formatDay(startDate) === formatDay(endDate)) {
        return { date: formatDay(startDate), time: `${formatTime(startDate)} – ${formatTime(endDate)}` }
    }
    return { date: `${formatDay(startDate)} – ${formatDay(endDate)}`, time: `${formatTime(startDate)} onwards` }
}

const formatPrize = (prize) => {
    const value = String(prize ?? '').trim()
    if (!value || /^(₹|rs\.?|inr)?\s*0+([.,]0+)?\s*(\/-)?$/i.test(value)) return null
    if (/^\d[\d,]*$/.test(value)) return `₹${Number(value.replace(/,/g, '')).toLocaleString('en-IN')}`
    return value
}

const getTeamSize = (event) => {
    if (!event.max_team_size) return null
    if (event.max_team_size === 1) return 'Individual'
    if (event.min_team_size === event.max_team_size) return `${event.max_team_size} members`
    return `${event.min_team_size || 1} – ${event.max_team_size} members`
}

const getOrganizers = (organizer) => {
    if (!organizer) return []
    const entries = Array.isArray(organizer) ? organizer : String(organizer).split(',')
    return entries
        .map((entry) => (Array.isArray(entry) ? entry : String(entry).split(':')))
        .map(([name, phone]) => ({ name: String(name || '').trim(), phone: String(phone || '').trim() }))
        .filter((person) => person.name)
}

/**
 * `initialEvent` comes with the page so that Google and link previews can read it; the browser then looks for newer
 * details. `settled` is false when only the browser can tell: after a click on a link, or when the backend did not
 * answer the server.
 */
const EventDetails = ({ initialEvent = null, path = '', settled = false }) => {
    const router = useRouter()
    const { eventId } = router.query
    const userData = useContext(AuthContext)
    const [event, setEvent] = useState(initialEvent)
    const [loading, setLoading] = useState(!settled)

    const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
    const mediaBase = process.env.NEXT_PUBLIC_MEDIA_BASE || host

    useEffect(() => {
        if (!eventId) return

        const fetchEvent = async () => {
            try {
                const matchesEvent = (e) => matchesEventAddress(e, eventId)

                let foundEvent = null

                // 1. Fetch single event directly from the live backend API
                try {
                    const singleRes = await fetch(`${host}/events/${encodeURIComponent(eventId)}`, {
                        method: 'GET',
                        headers: { 'Content-Type': 'application/json' },
                    })
                    if (singleRes.ok) {
                        const singleData = await singleRes.json()
                        const candidate = singleData.event || singleData.data || singleData
                        if (candidate && (candidate.id || candidate._id || candidate.name)) {
                            foundEvent = candidate
                        }
                    }
                } catch {
                    // continue to collection endpoints
                }

                // 2. Fallback to live /events list (supports slug/name URLs)
                if (!foundEvent) {
                    try {
                        const res = await fetch(`${host}/events`, {
                            method: 'GET',
                            headers: { 'Content-Type': 'application/json' },
                        })
                        if (res.ok) {
                            const data = await res.json()
                            const eventsArray = Array.isArray(data) ? data : (data.events || data.data || [])
                            foundEvent = eventsArray.find(matchesEvent)
                        }
                    } catch {
                        // continue to special events endpoint
                    }
                }

                // 3. Fallback to live /events/special list
                if (!foundEvent) {
                    try {
                        const specialRes = await fetch(`${host}/events/special`, {
                            method: 'GET',
                            headers: { 'Content-Type': 'application/json' },
                        })
                        if (specialRes.ok) {
                            const specialData = await specialRes.json()
                            const specialList = Array.isArray(specialData)
                                ? specialData
                                : (specialData.events || specialData.special_events || specialData.specialEvents || specialData.data || [])
                            foundEvent = specialList.find(matchesEvent)
                        }
                    } catch {
                        // no event found from live API
                    }
                }

                if (foundEvent && foundEvent.is_parent && !Array.isArray(foundEvent.sub_events)) {
                    try {
                        const parentRes = await fetch(`${host}/events/${encodeURIComponent(foundEvent.id || foundEvent._id || eventId)}`)
                        if (parentRes.ok) {
                            const parentData = await parentRes.json()
                            const detailed = parentData.event || parentData.data
                            if (detailed && Array.isArray(detailed.sub_events)) {
                                foundEvent = { ...foundEvent, sub_events: detailed.sub_events }
                            }
                        }
                    } catch (err) {
                        console.error('Failed to fetch sub-events', err)
                    }
                }

                if (foundEvent) {
                    let resolvedPoster = ''
                    const candidatePoster = foundEvent.poster_url || foundEvent.poster || foundEvent.poster_file || foundEvent.image
                    if (isAbsolutePosterUrl(candidatePoster)) {
                        resolvedPoster = candidatePoster
                    } else if (isLocalAssetPath(candidatePoster)) {
                        resolvedPoster = candidatePoster.startsWith('/') ? candidatePoster : `/${candidatePoster}`
                    } else if (candidatePoster) {
                        // S3 key (e.g. events/EVT-...) - fetch the signed URL dynamically
                        try {
                            const targetId = foundEvent.id || foundEvent._id || eventId
                            const posterRes = await fetch(`${host}/events/${encodeURIComponent(targetId)}/poster`)
                            if (posterRes.ok) {
                                const posterData = await posterRes.json()
                                if (posterData?.success && posterData?.url) {
                                    resolvedPoster = posterData.url
                                }
                            }
                        } catch (err) {
                            console.error('Failed to fetch poster URL', err)
                        }
                    }

                    if (!resolvedPoster) {
                        resolvedPoster = resolvePosterUrl(candidatePoster, mediaBase) || DEFAULT_POSTER
                    }

                    // The address of a poster is signed anew each time: keep the one that is already on the page
                    if (isAbsolutePosterUrl(initialEvent?.poster)) resolvedPoster = initialEvent.poster

                    setEvent({
                        ...foundEvent,
                        poster: resolvedPoster,
                        poster_url: resolvedPoster,
                        name: foundEvent.name || foundEvent.title || '',
                    })
                }
            } catch (e) {
                console.error('Failed to fetch event', e)
            } finally {
                setLoading(false)
            }
        }

        fetchEvent()
    }, [eventId, host, mediaBase, initialEvent])

    const [registeringId, setRegisteringId] = useState('')
    const [registrationResult, setRegistrationResult] = useState(null)
    const { run: runWithAadhar, modal: aadharModal } = useAadharRetry()
    const { ask: askForStay, modal: stayModal } = useStayQuestion()
    const isRegistering = Boolean(registeringId)

    useEffect(() => {
        setRegistrationResult(null)
    }, [eventId])

    async function registerFor(target) {
        if (isRegistering) return

        if (!userData.isAuth) {
            router.push(`/userLogin?callbackUrl=${encodeURIComponent(router.asPath)}`)
            return
        }
        if (target.is_parent) {
            toast.info('Choose one of the sub-events below to register.')
            return
        }
        if (target.is_active === false) {
            toast.info('Registration Closed !')
            return
        }

        const targetId = target.id || target._id
        setRegisteringId(targetId)
        try {
            const isSolo = target.is_solo || (target.max_team_size === 1 && target.min_team_size === 1) || target.max_team_size === 1
            if (isSolo) {
                const withStay = await askForStay(target)
                if (withStay === null) return
                const result = await runWithAadhar(() => soloEventRegistrationNew(targetId, router, () => {}, { withStay }))
                if (result && !result.openedGateway) {
                    setRegistrationResult({ ...result, event_name: (target.name || '').split('#')[0] })
                }
            } else {
                await router.push({
                    pathname: `/event-registration/${targetId}`,
                    query: {
                        id: targetId,
                        name: target.name,
                        description: target.description,
                        max_team_size: target.max_team_size,
                        min_team_size: target.min_team_size,
                        registration_fee: target.registration_fee,
                        user_type: userData.state?.user?.user_type || '',
                        tags: target.tags,
                    },
                })
            }
        } catch (error) {
            console.error(error)
            toast.error('Something went wrong')
        } finally {
            setRegisteringId('')
        }
    }

    const handleRagister = () => registerFor(event)

    if (loading) {
        return (
            <>
                <Head>
                    <title>Loading Event - Anwesha 2027</title>
                </Head>
                <div className={styles.eventPage}>
                    <Loader label="Loading event…" fullPage />
                </div>
            </>
        )
    }

    if (!event) {
        return (
            <>
                <Head>
                    <title>Event Not Found - Anwesha 2027</title>
                    <meta name="robots" content="noindex, follow" />
                </Head>
                <div className={styles.eventPage}>
                    <div className={styles.state}>
                        <h1>Event not found</h1>
                        <p>This event may have been moved or is no longer available.</p>
                        <button className={styles.secondaryButton} onClick={() => router.push('/events')}>
                            Browse all events
                        </button>
                    </div>
                </div>
            </>
        )
    }

    const description = (event.description || '').replace(/\\n/g, '<br />')
    const title = (event.name || '').split('#')[0]
    const schedule = getSchedule(event.start_time, event.end_time)
    const venue = event.venue || event.Venue
    const teamSize = getTeamSize(event)
    const prize = formatPrize(event.prize)
    const fee = Number(event.registration_fee) > 0 ? `₹${Number(event.registration_fee).toLocaleString('en-IN')}` : 'Free'
    const deadline = event.registration_deadline ? new Date(event.registration_deadline) : null
    const hasDeadline = Boolean(deadline) && !Number.isNaN(deadline.getTime())
    const registrationClosed = event.is_active === false || (hasDeadline && Date.now() > deadline.getTime())
    const organizers = getOrganizers(event.organizer)
    const mediaLabel = event.video && /youtu/i.test(event.video) ? 'Watch trailer' : 'Rulebook'
    const subEvents = Array.isArray(event.sub_events)
        ? [...event.sub_events].filter((sub) => sub.is_active !== false).sort((a, b) => (a.order || 0) - (b.order || 0))
        : []
    const isParent = Boolean(event.is_parent)
    const subEventCount = subEvents.length
    const isPaymentPending = Boolean(registrationResult) && (
        registrationResult.payment_required ||
        String(registrationResult.payment_status || '').toUpperCase() === 'PENDING'
    )

    const chips = [
        event.is_special && event.special_event_type && event.special_event_type !== 'OTHER'
            ? event.special_event_type.replace(/_/g, ' ')
            : null,
        ...(Array.isArray(event.tags) ? event.tags.map((tag) => String(tag).replace(/_/g, ' ')) : []),
        event.is_online ? 'Online' : 'On campus',
    ].filter(Boolean)

    const facts = [
        schedule && { label: 'Date', value: schedule.date, Icon: CalendarDays },
        schedule && { label: 'Time', value: schedule.time, Icon: Clock },
        !schedule && event.Date && { label: 'Date', value: event.Date, Icon: CalendarDays },
        !schedule && event.Time && { label: 'Time', value: event.Time, Icon: Clock },
        venue && { label: 'Venue', value: venue, Icon: MapPin },
        teamSize && { label: 'Team size', value: teamSize, Icon: Users },
        prize && { label: 'Prizes', value: prize, Icon: Trophy },
    ].filter(Boolean)
    const cleanDesc = summaryOf(event.description || event.Description)
    const pageTitle = title
        ? `${title} | Anwesha 2027, IIT Patna`
        : 'Event Details | Anwesha 2027, IIT Patna'
    const pageDescription = cleanDesc || `${title} at Anwesha 2027, the annual socio-cultural festival of IIT Patna.`
    const pagePath = path || eventPath(event)
    const rawPoster = event.poster_url || event.poster
    // Signed poster addresses stop working after a while, this one always leads to the poster
    const shareImage =
        rawPoster && rawPoster !== DEFAULT_POSTER
            ? `/api/backend/events/${encodeURIComponent(event.id || event._id)}/poster?redirect=true`
            : undefined

    return (
        <>
            <Seo
                title={pageTitle}
                description={pageDescription}
                path={pagePath}
                image={shareImage}
                imageAlt={`${title} at Anwesha 2027`}
                jsonLd={eventStructuredData({
                    event,
                    title,
                    description: pageDescription,
                    path: pagePath,
                    image: shareImage || OG_IMAGE,
                })}
            />
            <Head>
                <link
                    href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap"
                    rel="stylesheet"
                />
            </Head>
            <div className={styles.eventPage}>
                <div className={styles.eventShell}>
                    <Link className={styles.backLink} href="/events">
                        <ArrowLeft size={16} aria-hidden="true" />
                        All events
                    </Link>

                    <header className={styles.hero}>
                        <h1 className={styles.eventTitle}>{title}</h1>
                        {chips.length > 0 && (
                            <ul className={styles.chips}>
                                {chips.map((chip) => (
                                    <li key={chip} className={styles.chip}>{chip}</li>
                                ))}
                            </ul>
                        )}
                    </header>

                    {registrationResult ? (
                        <div className={`${styles.resultCard} ${isPaymentPending ? styles.resultPending : styles.resultSuccess}`}>
                            <h2>{isPaymentPending ? 'Complete your payment' : <><FiCheckCircle aria-hidden="true" style={{ display: 'inline', verticalAlign: '-0.15em' }} /> You are registered</>}</h2>
                            {isPaymentPending ? (
                                <>
                                    {Number(registrationResult.amount_due) > 0 && (
                                        <p className={styles.resultAmount}>Amount due: ₹{registrationResult.amount_due}</p>
                                    )}
                                    <p>Your spot is reserved until the payment is done. You can also pay later from your profile.</p>
                                </>
                            ) : (
                                <p>You have successfully registered for {registrationResult.event_name || title || 'this event'}. See you there!</p>
                            )}
                            <div className={styles.resultActions}>
                                <button className={styles.registerButton} onClick={() => router.push('/profile')}>
                                    Go to profile
                                </button>
                                <button className={styles.secondaryButton} onClick={() => setRegistrationResult(null)}>
                                    Back to event
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.eventBody}>
                            <aside className={styles.sidebar}>
                                <img
                                    src={event.poster || event.poster_url || '/events/poster.png'}
                                    alt={`${title} poster`}
                                    className={styles.poster}
                                    onError={(e) => {
                                        const targetId = event.id || event._id || eventId;
                                        if (targetId && !e.target.dataset.retried) {
                                            e.target.dataset.retried = 'true';
                                            fetch(`${host}/events/${targetId}/poster?fresh=true`)
                                                .then(r => r.json())
                                                .then(data => {
                                                    if (data?.success && data?.url) {
                                                        e.target.src = data.url;
                                                    } else {
                                                        e.target.src = '/events/poster.png';
                                                    }
                                                })
                                                .catch(() => {
                                                    e.target.src = '/events/poster.png';
                                                });
                                        } else if (!e.target.src.endsWith('/events/poster.png')) {
                                            e.target.src = '/events/poster.png';
                                        }
                                    }}
                                />

                                {isParent ? (
                                    <div className={styles.registerCard}>
                                        <p className={styles.deadline}>
                                            {subEventCount > 0
                                                ? `This event has ${subEventCount} sub-event${subEventCount === 1 ? '' : 's'}, each with its own registration.`
                                                : 'Sub-events for this event will be announced soon.'}
                                        </p>
                                        {subEventCount > 0 && (
                                            <a className={styles.registerButton} href="#sub-events">
                                                Choose a sub-event
                                            </a>
                                        )}
                                        {event.video && (
                                            <a className={styles.secondaryButton} target="_blank" rel="noreferrer" href={event.video}>
                                                {mediaLabel === 'Rulebook' ? <FileText size={18} aria-hidden="true" /> : <PlayCircle size={18} aria-hidden="true" />}
                                                {mediaLabel}
                                            </a>
                                        )}
                                    </div>
                                ) : (
                                <div className={styles.registerCard}>
                                    <div className={styles.feeRow}>
                                        <span>Entry fee</span>
                                        <strong>{fee}</strong>
                                    </div>
                                    {event.parent_event_id && (
                                        <button
                                            type="button"
                                            className={styles.backLink}
                                            style={{ marginBottom: 0 }}
                                            onClick={() => router.push(`/events/${encodeURIComponent(event.parent_event_id)}`)}
                                        >
                                            <ArrowLeft size={14} aria-hidden="true" />
                                            See all sub-events
                                        </button>
                                    )}
                                    {hasDeadline && (
                                        <p className={styles.deadline}>
                                            {registrationClosed ? 'Registration closed on ' : 'Register by '}
                                            {formatDay(deadline)}
                                        </p>
                                    )}
                                    <button
                                        className={styles.registerButton}
                                        onClick={handleRagister}
                                        disabled={isRegistering || registrationClosed}
                                    >
                                        {registrationClosed ? 'Registration closed' : (
                                            <ButtonLoader loading={isRegistering} label="Registering…">Register now</ButtonLoader>
                                        )}
                                    </button>
                                    {event.video && (
                                        <a className={styles.secondaryButton} target="_blank" rel="noreferrer" href={event.video}>
                                            {mediaLabel === 'Rulebook' ? <FileText size={18} aria-hidden="true" /> : <PlayCircle size={18} aria-hidden="true" />}
                                            {mediaLabel}
                                        </a>
                                    )}
                                </div>
                                )}
                            </aside>

                            <div className={styles.eventInfo}>
                                {facts.length > 0 && (
                                    <dl className={styles.facts}>
                                        {facts.map(({ label, value, Icon }) => (
                                            <div key={label} className={styles.fact}>
                                                <Icon className={styles.factIcon} size={22} strokeWidth={1.6} aria-hidden="true" />
                                                <div>
                                                    <dt>{label}</dt>
                                                    <dd>{value}</dd>
                                                </div>
                                            </div>
                                        ))}
                                    </dl>
                                )}

                                {subEventCount > 0 && (
                                    <section className={styles.section} id="sub-events" aria-labelledby="sub-events-title">
                                        <h2 id="sub-events-title">Sub-events</h2>
                                        <ul className="grid list-none gap-4 p-0 sm:grid-cols-2">
                                            {subEvents.map((sub) => (
                                                <SubEventCard
                                                    key={sub.id}
                                                    event={sub}
                                                    registering={registeringId === sub.id}
                                                    disabled={isRegistering}
                                                    onRegister={registerFor}
                                                />
                                            ))}
                                        </ul>
                                    </section>
                                )}

                                {description && (
                                    <section className={styles.section}>
                                        <h2>About the event</h2>
                                        <div className={styles.description} dangerouslySetInnerHTML={{ __html: description }} />
                                    </section>
                                )}

                                {organizers.length > 0 && (
                                    <section className={styles.section}>
                                        <h2>Contact the organisers</h2>
                                        <ul className={styles.organizers}>
                                            {organizers.map((person) => (
                                                <li key={`${person.name}-${person.phone}`} className={styles.organizer}>
                                                    <span className={styles.organizerName}>{person.name}</span>
                                                    {person.phone && (
                                                        <span className={styles.organizerPhone}>
                                                            <Phone size={15} aria-hidden="true" />
                                                            {person.phone}
                                                        </span>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <ToastContainer />
            </div>
            {stayModal}
            {aadharModal}
        </>
    )
}

/** Without the key, the details of one event would stay while the next one loads. */
export default function EventDetailsPage(props) {
    const { query } = useRouter()
    return <EventDetails key={query.eventId} {...props} />
}

export async function getServerSideProps({ params, req, res }) {
    const address = params.eventId
    if (isPageChange(req)) return { props: {} }

    try {
        const found = await getPublishedEvent(address)
        if (found) {
            const candidate = found.poster_url || found.poster || found.poster_file || ''
            const poster = isAbsolutePosterUrl(candidate) || isLocalAssetPath(candidate) ? candidate : ''
            const initialEvent = { ...found, name: found.name || found.title || '', poster, poster_url: poster }
            const path = eventPath(found, await getPublishedEvents())
            cacheFor(res, 60)
            // Takes out undefined values, which Next.js refuses
            return { props: { initialEvent: JSON.parse(JSON.stringify(initialEvent)), path, settled: true } }
        }
        res.statusCode = 404
        return { props: { settled: true } }
    } catch (error) {
        console.error('Event page without the backend:', error.message)
        // "Try again later" keeps Google from forgetting a page that exists. The browser tries by itself.
        res.statusCode = 503
        return { props: {} }
    }
}
