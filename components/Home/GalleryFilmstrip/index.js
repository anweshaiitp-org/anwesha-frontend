import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { MarbleButton } from '../shared/HomePrimitives'
import { cloudinaryUrl } from '../../../lib/cloudinary'
import styles from './GalleryFilmstrip.module.css'

// Primary extracted Figma Frame 239568 filmstrip frames supplemented by existing repo moments.
const PHONE = 'w_800,c_scale,f_auto,q_auto'
const FILMSTRIP_IMAGES = [
    { src: cloudinaryUrl('anwesha/home27/gallery/film-left.webp'), small: cloudinaryUrl('anwesha/home27/gallery/film-left.webp', PHONE), alt: 'Stage performance illuminated in blue and purple lights' },
    { src: cloudinaryUrl('anwesha/home27/gallery/film-center.webp'), small: cloudinaryUrl('anwesha/home27/gallery/film-center.webp', PHONE), alt: 'Anwesha concert crowd and performers on main stage' },
    { src: cloudinaryUrl('anwesha/home27/gallery/film-right.webp'), alt: 'Vocalist performing under dramatic red stage lighting' },
    { src: cloudinaryUrl('anwesha/home27/gallery/moment-dj.webp'), small: cloudinaryUrl('anwesha/home27/gallery/moment-dj.webp', PHONE), alt: 'DJ night crowd under festival lasers' },
    { src: cloudinaryUrl('anwesha/home27/gallery/moment-band.webp'), alt: 'Live band performing during Anwesha pronite' },
    { src: cloudinaryUrl('anwesha/home27/gallery/moment-song.webp'), alt: 'Audience celebrating during Anwesha musical evening' },
]

// Duplicate slides for seamless infinite horizontal filmstrip loop
const LOOP_SLIDES = [...FILMSTRIP_IMAGES, ...FILMSTRIP_IMAGES]
const LOOP_DURATION = 26
const STEP = LOOP_DURATION / FILMSTRIP_IMAGES.length
// Start many loops in, so stepping back never reaches the beginning of the tween.
const LOOP_OFFSET = LOOP_DURATION * 1000

/** Full-color continuous filmstrip with sprocket holes. */
const Film = forwardRef(function Film({ near }, ref) {
    return (
        <div ref={ref} className={`${styles.marqueeTrack} ${styles.developed}`}>
            {LOOP_SLIDES.map((data, idx) => (
                <div
                    key={`${data.src}-${idx}`}
                    aria-hidden={idx >= FILMSTRIP_IMAGES.length || undefined}
                    className={`${styles.frameCard} ${idx % 2 === 1 ? styles.frameWide : styles.frameStandard}`}
                >
                    <img
                        srcSet={data.small && `${data.small} 800w, ${data.src} 1280w`}
                        sizes={idx % 2 === 1 ? '(max-width: 900px) 78vw, 42vw' : '(max-width: 900px) 56vw, 28vw'}
                        src={data.src}
                        alt={idx < FILMSTRIP_IMAGES.length ? data.alt : ''}
                        className={styles.frameImg}
                        draggable={false}
                        loading={near ? 'eager' : 'lazy'}
                    />
                </div>
            ))}
        </div>
    )
})

/**
 * Anwesha Through the Lens. Full-color filmstrip sliding continuously.
 *
 * The strip slides by itself on every screen size. It rests while hovered, focused or off
 * screen, and the arrows and swipes step one frame.
 * With reduced motion it stands still and the same controls jump between frames.
 */
export default function GalleryFilmstrip() {
    const sectionRef = useRef(null)
    const trackRef = useRef(null)
    const loopTweenRef = useRef(null)
    const stepTargetRef = useRef(null)
    const pointerStartX = useRef(null)
    const reduceMotion = useReducedMotion()
    const [near, setNear] = useState(false)

    // Lazy frames waiting beside the strip would only load once they slid into view, and pass
    // by blank. So the whole reel is fetched when the section is a screen and a half away.
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return
                setNear(true)
                observer.disconnect()
            },
            { rootMargin: '150% 0px' }
        )
        observer.observe(sectionRef.current)
        return () => observer.disconnect()
    }, [])

    const stepBy = useCallback(
        (dir) => {
            const tween = loopTweenRef.current
            if (!tween) return
            // Quick clicks add up instead of restarting from wherever the strip happens to be.
            const target = (stepTargetRef.current ?? tween.totalTime()) + dir * STEP
            if (reduceMotion) {
                tween.totalTime(target)
                return
            }
            stepTargetRef.current = target
            gsap.to(tween, {
                totalTime: target,
                duration: 0.6,
                ease: 'power2.out',
                overwrite: 'auto',
                onComplete: () => {
                    stepTargetRef.current = null
                },
            })
        },
        [reduceMotion]
    )

    const goPrev = useCallback(() => stepBy(-1), [stepBy])
    const goNext = useCallback(() => stepBy(1), [stepBy])

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger)
        let observer

        const ctx = gsap.context(() => {
            const loop = gsap.to(trackRef.current, {
                xPercent: -50,
                duration: LOOP_DURATION,
                ease: 'none',
                repeat: -1,
                paused: Boolean(reduceMotion),
            })
            loop.totalTime(LOOP_OFFSET)
            loopTweenRef.current = loop
            if (reduceMotion) return

            // No work while the strip is off screen.
            observer = new IntersectionObserver(([entry]) => loop.paused(!entry.isIntersecting))
            observer.observe(sectionRef.current)

            gsap.from(
                '[data-gallery-reveal]',
                {
                    y: 26,
                    opacity: 0,
                    duration: 0.8,
                    stagger: 0.1,
                    ease: 'power3.out',
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start: 'top 92%',
                        once: true,
                    },
                }
            )
        }, sectionRef)

        return () => {
            observer?.disconnect()
            gsap.killTweensOf(loopTweenRef.current)
            loopTweenRef.current = null
            stepTargetRef.current = null
            ctx.revert()
        }
    }, [reduceMotion])

    const setSpeed = (timeScale) => {
        if (!loopTweenRef.current || reduceMotion) return
        gsap.to(loopTweenRef.current, { timeScale, duration: 0.4, ease: 'power2.out', overwrite: 'auto' })
    }
    // Mouse only: a tap also fires "enter", and would leave the strip stopped on phones.
    const handlePointerEnter = (e) => e.pointerType === 'mouse' && setSpeed(0)
    const handlePointerLeave = (e) => e.pointerType === 'mouse' && setSpeed(1)

    const handlePointerDown = (e) => {
        pointerStartX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null
    }

    const handlePointerUp = (e) => {
        if (pointerStartX.current === null) return
        const endX = e.clientX ?? e.changedTouches?.[0]?.clientX ?? null
        if (endX !== null) {
            const dx = endX - pointerStartX.current
            if (dx > 40) goPrev()
            else if (dx < -40) goNext()
        }
        pointerStartX.current = null
    }

    return (
        <section
            ref={sectionRef}
            id="gallery"
            className={styles.section}
            aria-labelledby="gallery-heading"
        >
            <div className={styles.safelight} aria-hidden="true" />

            <div className={styles.header} data-gallery-reveal>
                <h2 id="gallery-heading" className={styles.heading}>
                    ANWESHA THROUGH THE LENS
                </h2>
                <p className={styles.subtitle}>
                    Relive the Moments That Defined Us
                </p>
            </div>

            <div className={styles.stripContainer}>

                <div
                    className={styles.filmstrip}
                    onPointerEnter={handlePointerEnter}
                    onPointerLeave={handlePointerLeave}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Anwesha gallery filmstrip"
                >
                    <div className={styles.marqueeViewport}>
                        <Film ref={trackRef} near={near} />
                    </div>
                </div>
            </div>

            <div
                className={styles.controls}
                data-gallery-reveal
                onFocus={(e) => e.target.matches(':focus-visible') && setSpeed(0)}
                onBlur={() => setSpeed(1)}
            >
                <button
                    type="button"
                    className={styles.arrowBtn}
                    onClick={goPrev}
                    aria-label="Previous gallery photo"
                >
                    <img
                        src="/home27/gallery/arrow-left.webp"
                        alt=""
                        aria-hidden="true"
                        className={styles.arrowImg}
                    />
                </button>

                <MarbleButton href="/gallery">
                    VIEW MORE
                </MarbleButton>

                <button
                    type="button"
                    className={styles.arrowBtn}
                    onClick={goNext}
                    aria-label="Next gallery photo"
                >
                    <img
                        src="/home27/gallery/arrow-right.webp"
                        alt=""
                        aria-hidden="true"
                        className={`${styles.arrowImg} ${styles.arrowFlip}`}
                    />
                </button>
            </div>
        </section>
    )
}
