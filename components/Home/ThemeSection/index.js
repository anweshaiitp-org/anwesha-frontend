import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { THEME_CONFIG } from './themeConfig'
import styles from './ThemeSection.module.css'

// Same condition as the stylesheet: here the section is a plain, still layout.
const STILL = '(prefers-reduced-motion: reduce), (max-height: 540px)'
const NARROW = '(max-width: 900px)'

const STORY = THEME_CONFIG.description

const words = (part) => {
    const text = typeof part === 'string' ? part : part.gold
    return text.split(' ').map((word) => ({ word, gold: typeof part !== 'string' }))
}

/** Each word is its own span so the light can travel along the sentence. */
function Verse({ parts }) {
    return (
        <p className={styles.body} data-theme-verse>
            {parts.flatMap(words).map(({ word, gold }, i) => (
                <React.Fragment key={i}>
                    <span data-theme-word className={gold ? styles.highlight : undefined}>
                        {word}
                    </span>{' '}
                </React.Fragment>
            ))}
        </p>
    )
}

/**
 * This Year's Theme, told by scrolling. The section is taller than the screen and its stage
 * sticks: gold shards drift over the title, fuse into the Mobius ring, the ring steps aside
 * and the words light up one by one. The still image takes over when WebGL2 is missing,
 * when motion is reduced, and on very short screens.
 */
export default function ThemeSection() {
    const sectionRef = useRef(null)
    const stageRef = useRef(null)
    const canvasRef = useRef(null)
    const [still, setStill] = useState(false)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        const query = window.matchMedia(STILL)
        const update = () => setStill(query.matches)
        update()
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
    }, [])

    useEffect(() => {
        if (still || window.matchMedia(STILL).matches) return undefined
        gsap.registerPlugin(ScrollTrigger)
        const section = sectionRef.current
        const stage = stageRef.current
        const ring = { progress: 0, x: 0, y: 0, scale: 1, spin: 0 }
        const cleanups = []
        let cancelled = false
        let scene = null
        let visible = false

        const tick = (_, deltaMs) => {
            if (!visible || !scene) return
            Object.assign(scene.state, ring)
            scene.tick(deltaMs / 1000)
        }
        gsap.ticker.add(tick)
        cleanups.push(() => gsap.ticker.remove(tick))

        // Fetch the 3D code one screen early, and draw only while the stage is in view.
        const loader = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return
                loader.disconnect()
                import('./mobiusScene')
                    .then(({ createMobiusScene }) => (cancelled ? null : createMobiusScene(canvasRef.current)))
                    .then((created) => {
                        if (cancelled) {
                            created?.destroy()
                            return
                        }
                        scene = created
                        if (!scene) setFailed(true)
                        else scene.onLost = () => setFailed(true)
                    })
                    .catch((err) => {
                        console.error(err)
                        if (!cancelled) setFailed(true)
                    })
            },
            { rootMargin: '100% 0px' }
        )
        loader.observe(section)
        const viewer = new IntersectionObserver((entries) => {
            visible = entries[entries.length - 1].isIntersecting
        })
        viewer.observe(stage)
        cleanups.push(() => {
            loader.disconnect()
            viewer.disconnect()
        })

        const onMove = (e) => {
            if (e.pointerType !== 'mouse') return
            const r = stage.getBoundingClientRect()
            scene?.point(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
        }
        const onLeave = () => scene?.point(0, 0)
        stage.addEventListener('pointermove', onMove, { passive: true })
        stage.addEventListener('pointerleave', onLeave)
        cleanups.push(() => {
            stage.removeEventListener('pointermove', onMove)
            stage.removeEventListener('pointerleave', onLeave)
        })

        const mm = gsap.matchMedia(sectionRef)
        const build = (narrow) => {
            const scrollTrigger = { trigger: section, start: 'top 85%', end: 'bottom bottom', scrub: 0.7 }
            const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger })
            const verses = gsap.utils.toArray('[data-theme-verse]')
            const wordsOf = (verse) => verse.querySelectorAll('[data-theme-word]')
            const light = { opacity: 1, duration: 0.05, ease: 'power1.out' }

            tl.fromTo(ring, { progress: 0, scale: narrow ? 0.95 : 0.98 }, { progress: 1, duration: 0.42, ease: 'power1.inOut' }, 0.13)
                .fromTo(ring, { spin: -1.6 }, { spin: 1.6, duration: 1 }, 0)
                .fromTo('[data-theme-title="a"]', { xPercent: -14 }, { xPercent: 0, duration: 0.42, ease: 'power2.out' }, 0)
                .fromTo('[data-theme-title="b"]', { xPercent: 14 }, { xPercent: 0, duration: 0.42, ease: 'power2.out' }, 0)
                .fromTo('[data-theme-heading]', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.14, ease: 'power2.out' }, 0)
                .fromTo('[data-theme-subtitle]', { y: 10, opacity: 0, letterSpacing: '0.22em' }, { y: 0, opacity: 1, letterSpacing: '0.08em', duration: 0.18, ease: 'power2.out' }, 0.04)
                .fromTo('[data-theme-halo]', { opacity: 0.15, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.5 }, 0.05)
                // Step aside for the words
                .to(ring, { x: narrow ? 0 : -0.46, y: narrow ? 0.34 : 0, scale: narrow ? 0.66 : 0.92, duration: 0.13, ease: 'power2.inOut' }, 0.54)
                .to('[data-theme-halo]', { xPercent: narrow ? 0 : -46, yPercent: narrow ? -34 : 0, duration: 0.13, ease: 'power2.inOut' }, 0.54)
                .to('[data-theme-title]', { opacity: 0, duration: 0.09 }, 0.53)

            if (narrow) {
                // One verse at a time: both together would not fit a phone.
                tl.fromTo(wordsOf(verses[0]), { opacity: 0.0 }, { ...light, stagger: { amount: 0.11 } }, 0.62)
                    .to(verses[0], { opacity: 0, y: -14, duration: 0.03 }, 0.81)
                    .fromTo(wordsOf(verses[1]), { opacity: 0.0 }, { ...light, stagger: { amount: 0.08 } }, 0.84)
            } else {
                tl.fromTo('[data-theme-copy]', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.58).fromTo(
                    '[data-theme-word]',
                    { opacity: 0.14 },
                    { ...light, stagger: { amount: 0.28 } },
                    0.62
                )
            }
            tl.to({}, { duration: 0.001 }, 1)
        }
        mm.add(NARROW, () => build(true))
        mm.add(`not all and ${NARROW}`, () => build(false))
        cleanups.push(() => mm.revert())

        return () => {
            cancelled = true
            cleanups.reverse().forEach((fn) => fn())
            scene?.destroy()
        }
    }, [still])

    return (
        <section ref={sectionRef} id="theme" className={styles.section} data-failed={failed || undefined} aria-labelledby="theme-heading">
            <div ref={stageRef} className={styles.stage}>
                <div className={styles.dawn} aria-hidden="true" />
                <div className={styles.header}>
                    <h2 id="theme-heading" className={styles.heading} data-theme-heading>
                        {THEME_CONFIG.heading}
                    </h2>
                    {THEME_CONFIG.tagline && (
                        <p className={styles.subtitle} data-theme-subtitle>
                            {THEME_CONFIG.tagline}
                        </p>
                    )}
                </div>

                <p className={styles.title} aria-hidden="true">
                    <span data-theme-title="a">{THEME_CONFIG.displayTitle[0]}</span>{' '}
                    <span data-theme-title="b">{THEME_CONFIG.displayTitle[1]}</span>
                </p>

                <div className={styles.halo} data-theme-halo aria-hidden="true" />
                <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
                <img
                    src="/home27/theme/mobius-gold.webp"
                    alt={THEME_CONFIG.imageAlt}
                    className={styles.stillRing}
                    loading="lazy"
                />

                <div className={styles.copy} data-theme-copy>
                    {STORY.map((parts, i) => (
                        <Verse key={i} parts={parts} />
                    ))}
                </div>
            </div>
        </section>
    )
}
