import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { Play } from 'lucide-react'
import { MarbleButton } from '../shared/HomePrimitives'
import Glow from '../shared/Glow'
import styles from './Aftermovie.module.css'

const YOUTUBE_ID = 'WLTo_hYLc1A'
const THUMBNAIL = '/home27/aftermovie/thumbnail.webp'
const THUMBNAIL_SMALL = '/home27/aftermovie/thumbnail-800.webp'
const YT_ORIGIN = 'https://www.youtube.com'

// YouTube player states reported through the iframe API
const YT_PLAYING = 1
const YT_PAUSED = 2
const YT_ENDED = 0

/**
 * Aftermovie showcase. The letterbox opens as the screen arrives, and its
 * light spills onto the walls. Playing the film swaps in the YouTube player and dims the house.
 */
export default function AftermovieSection() {
    const sectionRef = useRef(null)
    const reduceMotion = useReducedMotion()
    const iframeRef = useRef(null)
    // idle: poster showing; playing / paused: the YouTube player is on screen
    const [phase, setPhase] = useState('idle')
    const playing = phase !== 'idle'

    // Drive the embedded player through YouTube's postMessage API (needs enablejsapi=1).
    const sendCommand = useCallback((func) => {
        iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func, args: [] }),
            YT_ORIGIN
        )
    }, [])

    const pause = useCallback(() => {
        sendCommand('pauseVideo')
        setPhase((p) => (p === 'idle' ? p : 'paused'))
    }, [sendCommand])

    const resume = useCallback(() => {
        sendCommand('playVideo')
        setPhase('playing')
    }, [sendCommand])

    // Keep the button in step when the viewer pauses or plays inside the player itself.
    useEffect(() => {
        if (!playing) return undefined
        const onMessage = (e) => {
            if (e.origin !== YT_ORIGIN || e.source !== iframeRef.current?.contentWindow) return
            let data
            try {
                data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
            } catch {
                return
            }
            const state = data?.info?.playerState
            if (state === YT_PLAYING) setPhase('playing')
            else if (state === YT_PAUSED || state === YT_ENDED) setPhase('paused')
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [playing])

    // Pause automatically whenever the aftermovie scrolls out of view (up or down).
    useEffect(() => {
        if (phase !== 'playing' || !sectionRef.current) return undefined
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) pause()
            },
            { threshold: 0.2 }
        )
        observer.observe(sectionRef.current)
        return () => observer.disconnect()
    }, [phase, pause])

    useEffect(() => {
        if (reduceMotion) return undefined
        gsap.registerPlugin(ScrollTrigger)

        const ctx = gsap.context(() => {
            gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: { trigger: '[data-after-screen]', start: 'top 96%', end: 'center 54%', scrub: 0.6 },
            })
                .fromTo('[data-after-screen]', { scale: 0.74 }, { scale: 1 }, 0)
                .fromTo('[data-after-bar]', { scaleY: 1 }, { scaleY: 0 }, 0)
                .fromTo('[data-after-poster]', { scale: 1.22 }, { scale: 1 }, 0)
                .fromTo('[data-after-spill]', { opacity: 0.2 }, { opacity: 1 }, 0)
                .fromTo('[data-after-title]', { y: 34, opacity: 0 }, { y: 0, opacity: 1 }, 0.12)
        }, sectionRef)

        return () => ctx.revert()
    }, [reduceMotion])

    const watch = () => {
        setPhase('playing')
        sectionRef.current?.querySelector('[data-after-screen]')?.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'center',
        })
    }

    return (
        <section
            ref={sectionRef}
            id="aftermovie"
            className={styles.section}
            data-playing={playing || undefined}
            aria-labelledby="aftermovie-heading"
        >
            <div className={styles.spill} data-after-spill aria-hidden="true">
                <Glow src={THUMBNAIL_SMALL} />
            </div>

            <h2 id="aftermovie-heading" className={styles.heading}>
                ANWESHA 2025: THE AFTERMOVIE
            </h2>

            <div className={styles.screen} data-after-screen>
                {playing ? (
                    <iframe
                        ref={iframeRef}
                        className={styles.iframe}
                        src={`https://www.youtube.com/embed/${YOUTUBE_ID}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
                        // Ask the player to report its state so the button can follow it.
                        onLoad={() =>
                            iframeRef.current?.contentWindow?.postMessage(
                                JSON.stringify({ event: 'listening', id: 'aftermovie', channel: 'widget' }),
                                YT_ORIGIN
                            )
                        }
                        title="Anwesha 2025 Official Aftermovie"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                    />
                ) : (
                    <button type="button" className={styles.posterBtn} onClick={watch} aria-label="Play Anwesha 2025 Aftermovie">
                        <img
                            srcSet={`${THUMBNAIL_SMALL} 800w, ${THUMBNAIL} 1400w`}
                            sizes="(max-width: 1240px) 100vw, 1240px"
                            src={THUMBNAIL}
                            alt="Anwesha 2025 Aftermovie stage fireworks thumbnail"
                            className={styles.posterImg}
                            data-after-poster
                            loading="lazy"
                        />
                        <span className={styles.bar} data-after-bar aria-hidden="true" />
                        <span className={`${styles.bar} ${styles.barBottom}`} data-after-bar aria-hidden="true" />
                        <span className={styles.titleCard} data-after-title>
                            Last Year&apos;s Magic
                        </span>
                        <span className={styles.playOverlay}>
                            <motion.span
                                className={styles.playCircle}
                                whileHover={reduceMotion ? undefined : { scale: 1.08 }}
                                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                            >
                                <Play size={34} fill="currentColor" strokeWidth={0} />
                            </motion.span>
                        </span>
                    </button>
                )}
            </div>

            <div className={styles.ctaWrap}>
                {phase === 'idle' && <MarbleButton onClick={watch}>WATCH NOW</MarbleButton>}
                {phase === 'playing' && <MarbleButton onClick={pause}>PAUSE</MarbleButton>}
                {phase === 'paused' && <MarbleButton onClick={resume}>PLAY</MarbleButton>}
            </div>
        </section>
    )
}
