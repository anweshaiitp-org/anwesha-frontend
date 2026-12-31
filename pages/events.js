import Head from 'next/head'
import { useCallback, useEffect, useMemo, useState } from 'react'
import EventsHero from '../components/Events/EventsHero'
import EventsGrid from '../components/Events/EventsGrid'
import SponsorsStrip from '../components/Events/SponsorsStrip'
import {
    getSpotlightEvents,
    normalizeEvent,
    sortEventsForGrid,
} from '../components/Events/eventsData'
import styles from '../styles/events.module.css'
import { cacheFor, getPublishedEvents, isPageChange } from '../lib/serverEvents'

const PAGE_TITLE = 'Events | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    "Explore competitions, stage battles, literary contests, fine arts, film, and flagship cultural events at Anwesha 2027, IIT Patna's annual socio-cultural festival."
const PAGE_URL = 'https://anwesha.iitp.ac.in/events'

/** `initialEvents` comes with the page so that Google finds the links to the events. The browser then looks for news. */
const Events = ({ initialEvents = null }) => {
    const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
    const mediaBase = process.env.NEXT_PUBLIC_MEDIA_BASE || ''

    const [initial] = useState(() => (initialEvents || []).map((ev) => normalizeEvent(ev, mediaBase)))
    const [events, setEvents] = useState(() => initial.filter((ev) => !ev.is_special && !ev.parent_event_id))
    const [specialEvents, setSpecialEvents] = useState(() =>
        initial.filter((ev) => ev.is_special && !ev.parent_event_id)
    )
    const [subEvents, setSubEvents] = useState(() => initial.filter((ev) => ev.parent_event_id))
    const [loading, setLoading] = useState(!initialEvents)
    const [error, setError] = useState('')
    const [searchQuery, setSearchQuery] = useState('')

    const loadEvents = useCallback(async () => {
        setLoading(!initialEvents)
        setError('')

        try {
            const [eventsRes, specialRes] = await Promise.all([
                fetch(`${host}/events`, {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' },
                }),
                fetch(`${host}/events/special`, {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' },
                }).catch(() => null),
            ])

            if (!eventsRes.ok) {
                throw new Error(`Request failed (${eventsRes.status})`)
            }

            const data = await eventsRes.json()
            const eventsArray = Array.isArray(data) ? data : data.events || data.data || []
            const normalized = eventsArray.map((ev) => normalizeEvent(ev, mediaBase))
            const topLevel = normalized.filter((ev) => !ev.parent_event_id)

            setEvents(topLevel)
            setSubEvents(normalized.filter((ev) => ev.parent_event_id))

            if (specialRes && specialRes.ok) {
                const specialData = await specialRes.json()
                const specialList = Array.isArray(specialData)
                    ? specialData
                    : specialData.events ||
                      specialData.special_events ||
                      specialData.specialEvents ||
                      specialData.data ||
                      []
                setSpecialEvents(
                    specialList
                        .map((ev) => normalizeEvent(ev, mediaBase))
                        .filter((ev) => !ev.parent_event_id)
                )
            } else {
                setSpecialEvents([])
            }
        } catch (err) {
            console.error('Failed to fetch events from API:', err)
            if (initialEvents) return
            setEvents([])
            setSpecialEvents([])
            setSubEvents([])
            setError(
                'Unable to load events from the server right now. Please check your connection or backend configuration and try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [host, mediaBase, initialEvents])

    useEffect(() => {
        loadEvents()
    }, [loadEvents])

    const orderedEvents = useMemo(() => sortEventsForGrid(events), [events])

    const trimmedQuery = searchQuery.trim()
    const isSearching = trimmedQuery.length > 0

    const filteredEvents = useMemo(() => {
        if (!isSearching) return orderedEvents
        const needle = trimmedQuery.toLowerCase()
        const matchingParents = new Set(
            subEvents
                .filter((sub) => (sub.title || '').toLowerCase().includes(needle))
                .map((sub) => sub.parent_event_id)
        )
        return orderedEvents.filter((ev) => {
            if (matchingParents.has(ev.id)) return true
            return [ev.title, ev.subtitle, ev.club, ev.venue, ev.shortDescription]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(needle)
        })
    }, [orderedEvents, subEvents, isSearching, trimmedQuery])

    const spotlightEvents = useMemo(() => {
        if (isSearching) return filteredEvents.slice(0, 3)
        return getSpotlightEvents(orderedEvents, specialEvents)
    }, [isSearching, filteredEvents, orderedEvents, specialEvents])

    const showEmptyWave = !loading && filteredEvents.length === 0

    return (
        <div className={styles.page}>
            <Head>
                <title>{PAGE_TITLE}</title>
                <meta name="description" content={PAGE_DESCRIPTION} />
                <link rel="canonical" href={PAGE_URL} key="canonical" />
                <meta property="og:type" content="website" key="og:type" />
                <meta property="og:url" content={PAGE_URL} key="og:url" />
                <meta property="og:title" content={PAGE_TITLE} key="og:title" />
                <meta
                    property="og:description"
                    content={PAGE_DESCRIPTION}
                    key="og:description"
                />
                <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
                <meta name="twitter:title" content={PAGE_TITLE} key="twitter:title" />
                <meta
                    name="twitter:description"
                    content={PAGE_DESCRIPTION}
                    key="twitter:description"
                />
                <link rel="icon" href="/logo_no_bg.svg" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Italiana&display=swap"
                    rel="stylesheet"
                />
            </Head>

            <div className={showEmptyWave ? styles.emptyWaveWrap : undefined}>
                {/* Section 1: Golden Wave Spotlight Hero — EXPLORE THE EVENTS, Search & 3 Featured Cards */}
                <EventsHero
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    spotlightEvents={spotlightEvents}
                    isSearching={isSearching}
                    loading={loading}
                    hasResults={filteredEvents.length > 0}
                />

                {/* Section 2: Full Events Grid with Figma Ratios & Glowing Golden Row Lines */}
                <EventsGrid
                    events={filteredEvents}
                    loading={loading}
                    error={error}
                    isSearching={isSearching}
                    searchQuery={searchQuery}
                    onResetSearch={() => setSearchQuery('')}
                    onRetry={loadEvents}
                />
            </div>

            {/* Sponsors Band */}
            <SponsorsStrip />
        </div>
    )
}

export default Events

export async function getServerSideProps({ req, res }) {
    if (isPageChange(req)) return { props: {} }
    try {
        const events = await getPublishedEvents()
        cacheFor(res, 60)
        return { props: { initialEvents: JSON.parse(JSON.stringify(events)) } }
    } catch (error) {
        console.error('Events page without the backend:', error.message)
        return { props: {} }
    }
}
