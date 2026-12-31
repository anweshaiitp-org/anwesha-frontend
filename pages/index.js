'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Seo from '../components/Seo'
import { FESTIVAL } from '../lib/structuredData'
import ScrollThread from '../components/Home/shared/ScrollThread'
import useFreshScrollTriggers from '../components/Home/shared/useFreshScrollTriggers'
import useSectionReveal from '../components/Home/shared/useSectionReveal'
import SectionSeam from '../components/Home/shared/SectionSeam'
import HeroSection from '../components/Home/HeroSection'
import EventsSpotlight from '../components/Home/EventsSpotlight'
import SpecialEventsSection from '../components/Home/SpecialEventsSection'
import FestPassesSection from '../components/Home/FestPassesSection'
import ContingentCall from '../components/Home/ContingentCall'
import StayOnCampus from '../components/Home/StayOnCampus'
import MerchandiseSection from '../components/Home/Merchandise'
import GalleryFilmstrip from '../components/Home/GalleryFilmstrip'
import AftermovieSection from '../components/Home/Aftermovie'
import ThemeSoon from '../components/Home/ThemeSoon'
import SponsorsSection from '../components/Home/Sponsors'

/**
 * Resolves event poster URLs coming from the backend API while preserving
 * absolute URLs and local public assets.
 */
const makePosterUrl = (url) => {
    if (!url) return '/events/poster.png'
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url
    }
    if (
        url === '/events/poster.png' ||
        url === '/events/poster1.png' ||
        url === 'events/poster.png' ||
        url === 'events/poster1.png' ||
        url.startsWith('/images/') ||
        url.startsWith('/pics/') ||
        url.startsWith('/home/') ||
        url.startsWith('/home27/') ||
        url.startsWith('/assets/') ||
        url.startsWith('/multicity/')
    ) {
        return url.startsWith('/') ? url : `/${url}`
    }

    const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
    const mediaBase = process.env.NEXT_PUBLIC_MEDIA_BASE || host
    const base = (mediaBase || '').replace(/\/$/, '')
    const path = url.startsWith('/') ? url : `/${url}`
    return `${base}${path}`
}

/**
 * Anwesha '27 homepage, staged as one night at the fest. Every act has its own place and light:
 *   Hero (the painted world) > Events (stage) > Special events > Passes (theatre) >
 *   Contingent call > Theme (the ring made whole) > Stay (campus at night) > Merch (sunrise rail) >
 *   Gallery (darkroom) > Aftermovie (cinema) > Sponsors
 */
const IndexPage = () => {
    useFreshScrollTriggers()
    const pageRef = useRef(null)
    useSectionReveal(pageRef)
    const [events, setEvents] = useState([])
    const [eventsLoading, setEventsLoading] = useState(true)
    const [eventsError, setEventsError] = useState(null)

    const fetchEvents = useCallback(async () => {
        const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
        setEventsLoading(true)
        setEventsError(null)
        try {
            const res = await fetch(`${host}/events`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
            })
            if (!res.ok) {
                setEventsError(`Unable to load events (${res.status}).`)
                return
            }
            const data = await res.json()
            const rawList = Array.isArray(data)
                ? data
                : Array.isArray(data?.events)
                ? data.events
                : Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.items)
                ? data.items
                : null

            if (!rawList) {
                setEventsError('Unexpected response from events service.')
                return
            }

            // Exclude sub-events so the spotlight carousel highlights primary events.
            setEvents(
                rawList.filter(
                    (event) =>
                        event &&
                        typeof event === 'object' &&
                        !event.parent_event_id
                )
            )
        } catch {
            setEventsError('Unable to reach events service.')
        } finally {
            setEventsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchEvents()
    }, [fetchEvents])

    return (
        <>
            <Seo
                title="Anwesha 2027 | Annual Socio-Cultural Festival | IIT Patna"
                description="Anwesha 2027 is the annual socio-cultural festival of IIT Patna, 5 to 7 February 2027: Pronites, star concerts, cultural competitions, exhibitions and workshops."
                path="/"
                jsonLd={FESTIVAL}
            />

            <div ref={pageRef} style={{ backgroundColor: '#04040a', width: '100%', overflowX: 'clip' }}>
                <ScrollThread />
                <HeroSection />
                {/* Seams fade each boundary through the night so no two backgrounds meet in a line */}
                <SectionSeam above={48} below={28} />
                <EventsSpotlight
                    events={events}
                    loading={eventsLoading}
                    error={eventsError}
                    onRetry={fetchEvents}
                    makePosterUrl={makePosterUrl}
                />
                <SectionSeam above={70} below={40} />
                <SpecialEventsSection />
                <SectionSeam above={60} below={40} />
                <FestPassesSection  />
                <ContingentCall />
                <SectionSeam above={90} below={60} />
                <ThemeSoon />
                <SectionSeam above={140} below={90} />
                <StayOnCampus />
                <SectionSeam above={90} below={70} />
                <MerchandiseSection />
                <SectionSeam above={70} below={60} />
                <GalleryFilmstrip />
                <SectionSeam above={100} below={90} />
                <AftermovieSection />
                <SectionSeam above={90} below={70} />
                <SponsorsSection />
            </div>
        </>
    )
}

export default IndexPage
