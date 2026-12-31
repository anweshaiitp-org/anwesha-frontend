import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { ChevronRight } from 'lucide-react'
import { MarbleButton } from '../shared/HomePrimitives'
import Loader from '../../Loader'
import styles from './EventsSpotlight.module.css'

/**
 * Normalizes event records coming from the backend API so we always render
 * real fetched events without hardcoded demo entries.
 */
function normalizeEvent(event, makePosterUrl) {
    const rawName = event?.name || event?.title || event?.['Event Name'] || 'Anwesha Event'
    const [titlePart, subtitlePart] = String(rawName).split('#')
    const rawPoster =
        event?.poster_url ||
        event?.poster_file ||
        event?.poster ||
        event?.image ||
        '/events/poster.png'

    return {
        id: event?.id || event?._id,
        title: (titlePart || rawName).trim(),
        subtitle: (subtitlePart || event?.club || event?.tagline || '').trim(),
        description: (event?.description || event?.short_description || '').trim(),
        venue: (event?.venue || '').trim(),
        poster: makePosterUrl(rawPoster),
    }
}

/** Circular signed offset in [-floor(len/2), floor(len/2)] */
function getRelativeOffset(index, activeIndex, total) {
    let diff = index - activeIndex
    if (diff > total / 2) diff -= total
    if (diff < -total / 2) diff += total
    return diff
}

/**
 * Explore the Events section matching Figma Frame 239588 (4017:38584):
 * dark textured navy stage wall, five overhead spotlights (center coral/pink),
 * 5-card progressive-scale carousel, purple glow on center card,
 * marble VIEW MORE pill, and stage-floor shadows.
 */
export default function EventsSpotlight({
    events = [],
    loading = false,
    error = null,
    onRetry,
    makePosterUrl,
}) {
    const router = useRouter()
    const reduceMotion = useReducedMotion()
    const sectionRef = useRef(null)
    const pointerStartX = useRef(null)

    const resolvePosterUrl = useCallback(
        (url) =>
            typeof makePosterUrl === 'function'
                ? makePosterUrl(url)
                : url || '/events/poster.png',
        [makePosterUrl]
    )

    const items = useMemo(
        () =>
            (Array.isArray(events) ? events : []).map((ev) =>
                normalizeEvent(ev, resolvePosterUrl)
            ),
        [events, resolvePosterUrl]
    )

    const [activeIndex, setActiveIndex] = useState(0)
    const [isPaused, setIsPaused] = useState(false)

    // Center the initial active item once events arrive.
    useEffect(() => {
        if (items.length > 0 && activeIndex >= items.length) {
            setActiveIndex(Math.min(2, Math.floor(items.length / 2)))
        }
    }, [items.length, activeIndex])

    useEffect(() => {
        if (items.length > 2) {
            setActiveIndex(Math.min(2, items.length - 1))
        }
    }, [items.length])

    const stepPrev = useCallback(() => {
        if (items.length === 0) return
        setActiveIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1))
    }, [items.length])

    const stepNext = useCallback(() => {
        if (items.length === 0) return
        setActiveIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1))
    }, [items.length])

    // Auto-advance carousel gently unless paused or reduced-motion is preferred.
    useEffect(() => {
        if (reduceMotion || isPaused || items.length < 2) return
        const id = setInterval(stepNext, 4200)
        return () => clearInterval(id)
    }, [reduceMotion, isPaused, items.length, stepNext])

    // GSAP ScrollTrigger entrance for spotlights + heading + carousel stage.
    useEffect(() => {
        if (reduceMotion || !sectionRef.current) return
        gsap.registerPlugin(ScrollTrigger)

        const ctx = gsap.context(() => {
            gsap.fromTo(
                '[data-events-light]',
                { opacity: 0.25 },
                {
                    opacity: 1,
                    duration: 1.1,
                    stagger: 0.08,
                    ease: 'power2.out',
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start: 'top 78%',
                        once: true,
                    },
                }
            )
            gsap.fromTo(
                '[data-events-reveal]',
                { y: 28, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.8,
                    stagger: 0.1,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start: 'top 75%',
                        once: true,
                    },
                }
            )
        }, sectionRef)

        return () => ctx.revert()
    }, [reduceMotion, items.length, loading, error])

    const handlePointerDown = (e) => {
        pointerStartX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null
    }

    const handlePointerUp = (e) => {
        if (pointerStartX.current === null) return
        const endX = e.clientX ?? e.changedTouches?.[0]?.clientX ?? null
        if (endX !== null) {
            const dx = endX - pointerStartX.current
            if (dx > 45) stepPrev()
            else if (dx < -45) stepNext()
        }
        pointerStartX.current = null
    }

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowLeft') stepPrev()
        if (e.key === 'ArrowRight') stepNext()
    }

    // Show the section only while loading or when actual event data exists.
    if (!loading && (error || items.length === 0)) {
        return null
    }

    return (
        <section
            ref={sectionRef}
            id="events"
            className={styles.stage}
            aria-labelledby="explore-events-heading"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onKeyDown={handleKeyDown}
        >
            {/* Textured plaster wall overlay */}
            <div className={styles.wallTexture} aria-hidden="true" />

            {/* Five overhead spotlights from the same photograph: outer 4 white, centre in full colour */}
            <div className={styles.spotlights} aria-hidden="true">
                {[0, 1, 2, 3, 4].map((slot) => (
                    <div
                        key={slot}
                        data-events-light
                        className={`${styles.spotlight} ${
                            slot === 2 ? styles.spotlightCenter : styles.spotlightOuter
                        }`}
                    >
                        <span className={styles.lampPhoto} />
                    </div>
                ))}
            </div>

            <div className={styles.inner}>
                <h2
                    id="explore-events-heading"
                    data-events-reveal
                    className={styles.heading}
                >
                    EXPLORE THE EVENTS
                </h2>

                {loading ? (
                    <div className={styles.statusWrap}>
                        <Loader label="Loading events…" />
                    </div>
                ) : error ? (
                    <div className={styles.emptyState} data-events-reveal role="alert">
                        <p>{typeof error === 'string' ? error : 'Unable to load events right now.'}</p>
                        {typeof onRetry === 'function' && (
                            <button
                                type="button"
                                onClick={onRetry}
                                className={styles.retryButton}
                            >
                                Retry
                            </button>
                        )}
                    </div>
                ) : items.length === 1 ? (
                    <div className={styles.singleShowcase} data-events-reveal>
                        <motion.button
                            type="button"
                            className={styles.singlePosterBtn}
                            whileHover={reduceMotion ? undefined : { y: -6, scale: 1.02 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                            onClick={() => items[0].id && router.push(`/events/${items[0].id}`)}
                            aria-label={`Open ${items[0].title}`}
                        >
                            <span className={styles.cardFace}>
                                <img
                                    src={items[0].poster}
                                    alt={items[0].title}
                                    className={styles.cardImg}
                                    loading="eager"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null
                                        e.currentTarget.src = '/events/poster.png'
                                    }}
                                />
                            </span>
                        </motion.button>

                        <div className={styles.singleDetails}>
                            <span className={styles.liveBadge}>
                                <span className={styles.liveDot} aria-hidden="true" />
                                LIVE NOW
                            </span>
                            <h3 className={styles.singleTitle}>{items[0].title}</h3>
                            {(items[0].subtitle || items[0].venue) && (
                                <p className={styles.singleMeta}>
                                    {[items[0].subtitle, items[0].venue].filter(Boolean).join(' · ')}
                                </p>
                            )}
                            <p className={styles.singleDesc}>
                                {items[0].description ||
                                    "Registrations are now open for this Anwesha '27 event. More events are dropping soon — stay tuned!"}
                            </p>
                            {items[0].id && (
                                <button
                                    type="button"
                                    className={styles.singleActionBtn}
                                    onClick={() => router.push(`/events/${items[0].id}`)}
                                >
                                    EXPLORE EVENT
                                    <ChevronRight size={18} />
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div
                        data-events-reveal
                        className={styles.carouselShell}
                        onPointerDown={handlePointerDown}
                        onPointerUp={handlePointerUp}
                        role="region"
                        aria-roledescription="carousel"
                        aria-label="Featured Anwesha events"
                    >
                        <button
                            type="button"
                            className={`${styles.arrowBtn} ${styles.navPrev}`}
                            onClick={stepPrev}
                            aria-label="Previous event"
                        >
                            <img
                                src="/home27/gallery/arrow-left.webp"
                                alt=""
                                aria-hidden="true"
                                className={styles.arrowImg}
                            />
                        </button>

                        <div className={styles.track}>
                            {items.map((item, idx) => {
                                const rel = getRelativeOffset(idx, activeIndex, items.length)
                                if (Math.abs(rel) > 2) return null

                                const isActive = rel === 0
                                const absRel = Math.abs(rel)

                                return (
                                    <motion.button
                                        key={item.id || `${item.title}-${idx}`}
                                        type="button"
                                        className={`${styles.card} ${
                                            isActive ? styles.cardActive : styles.cardSide
                                        }`}
                                        data-slot={rel}
                                        initial={false}
                                        // Framer owns the transform, so the -50% centring must live here.
                                        style={{ x: '-50%', y: '-50%' }}
                                        animate={{
                                            scale: isActive ? 1 : absRel === 1 ? 0.84 : 0.68,
                                            opacity: isActive ? 1 : absRel === 1 ? 0.88 : 0.68,
                                            zIndex: isActive ? 5 : absRel === 1 ? 3 : 1,
                                        }}
                                        whileHover={
                                            reduceMotion
                                                ? undefined
                                                : {
                                                      scale: isActive
                                                          ? 1.03
                                                          : absRel === 1
                                                          ? 0.88
                                                          : 0.72,
                                                  }
                                        }
                                        transition={{
                                            type: 'spring',
                                            stiffness: 240,
                                            damping: 26,
                                        }}
                                        onClick={() => {
                                            if (isActive && item.id) {
                                                router.push(`/events/${item.id}`)
                                            } else {
                                                setActiveIndex(idx)
                                            }
                                        }}
                                        aria-label={
                                            isActive
                                                ? `Open ${item.title}`
                                                : `Focus ${item.title}`
                                        }
                                    >
                                        <img
                                            src={item.poster}
                                            alt={item.title}
                                            className={styles.cardImg}
                                            loading={absRel <= 1 ? 'eager' : 'lazy'}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null
                                                e.currentTarget.src = '/events/poster.png'
                                            }}
                                        />
                                        <div className={styles.cardScrim}>
                                            <span className={styles.cardTitle}>{item.title}</span>
                                            {item.subtitle && (
                                                <span className={styles.cardSubtitle}>
                                                    {item.subtitle}
                                                </span>
                                            )}
                                        </div>
                                    </motion.button>
                                )
                            })}
                        </div>

                        <button
                            type="button"
                            className={`${styles.arrowBtn} ${styles.navNext}`}
                            onClick={stepNext}
                            aria-label="Next event"
                        >
                            <img
                                src="/home27/gallery/arrow-right.webp"
                                alt=""
                                aria-hidden="true"
                                className={`${styles.arrowImg} ${styles.arrowFlip}`}
                            />
                        </button>
                    </div>
                )}

                <div className={styles.ctaWrap} data-events-reveal>
                    <MarbleButton href="/events">
                        VIEW MORE
                    </MarbleButton>
                </div>
            </div>

        </section>
    )
}
