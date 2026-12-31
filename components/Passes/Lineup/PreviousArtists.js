import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useInView } from 'framer-motion'
import gsap from 'gsap'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import useStageIn from '../useStageIn'
import { Backdrop, Badge, Doodle, Silhouette } from './LineupArt'
import { alsoOnThisStage, previousArtists } from './lineupData'
import styles from './Lineup.module.css'

// How long one artist stays in front, in milliseconds
const STAY = 2200

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A native sideways scroller, so touch, trackpad and keyboard work by themselves and the page keeps its
 * vertical scroll. Tells which panel is in front and gives every panel its distance from there as --d.
 */
function useCollageRail(count) {
    const railRef = useRef(null)
    const drag = useRef(null)
    const [active, setActive] = useState(0)

    /** Where the rail has to be for a panel to stand in front: at the left on wide screens, centred on phones. */
    const restOf = useCallback((panel) => {
        const rail = railRef.current
        const anchor = parseFloat(getComputedStyle(rail).getPropertyValue('--anchor')) || 0
        const inset = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0
        return panel.offsetLeft - inset - (rail.clientWidth - panel.offsetWidth) * anchor
    }, [])

    useEffect(() => {
        const rail = railRef.current
        const panels = [...rail.querySelectorAll('[data-panel]')]
        const still = prefersStill()
        let rests = []
        let frame = 0
        const draw = () => {
            frame = 0
            let best = 0
            rests.forEach((rest, i) => {
                const away = (rest - rail.scrollLeft) / panels[i].offsetWidth
                if (!still) panels[i].style.setProperty('--d', Math.max(-2, Math.min(2, away)).toFixed(3))
                if (Math.abs(rest - rail.scrollLeft) < Math.abs(rests[best] - rail.scrollLeft)) best = i
            })
            setActive(best)
        }
        const wake = () => {
            if (!frame) frame = requestAnimationFrame(draw)
        }
        const observer = new ResizeObserver(() => {
            if (!railRef.current) return // The page is being left
            rests = panels.map(restOf)
            wake()
        })
        observer.observe(rail)
        rail.addEventListener('scroll', wake, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            rail.removeEventListener('scroll', wake)
        }
    }, [count, restOf])

    const goTo = useCallback(
        (index) => {
            const rail = railRef.current
            if (!rail) return // The page is being left
            const panel = rail.querySelectorAll('[data-panel]')[Math.max(0, Math.min(count - 1, index))]
            rail.scrollTo({ left: restOf(panel), behavior: prefersStill() ? 'auto' : 'smooth' })
        },
        [count, restOf]
    )

    // Dragging with a mouse. Touch already scrolls natively
    const handlers = {
        onPointerDown: (event) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return
            drag.current = { x: event.clientX, from: railRef.current.scrollLeft, moved: false }
        },
        onPointerMove: (event) => {
            const held = drag.current
            if (!held || held.done) return
            const by = event.clientX - held.x
            if (!held.moved && Math.abs(by) < 6) return
            if (!held.moved) {
                held.moved = true
                railRef.current.setPointerCapture(event.pointerId)
                railRef.current.dataset.dragging = 'true'
            }
            railRef.current.scrollLeft = held.from - by
        },
        onPointerUp: (event) => {
            const held = drag.current
            if (!held || held.done) return
            if (!held.moved) {
                drag.current = null
                return
            }
            held.done = true
            const by = event.clientX - held.x
            const rail = railRef.current
            const panels = [...rail.querySelectorAll('[data-panel]')]
            const near = panels.reduce((best, panel, i) => (Math.abs(restOf(panel) - rail.scrollLeft) < Math.abs(restOf(panels[best]) - rail.scrollLeft) ? i : best), 0)
            const start = panels.reduce((best, panel, i) => (Math.abs(restOf(panel) - held.from) < Math.abs(restOf(panels[best]) - held.from) ? i : best), 0)
            // A short flick still turns to the next artist
            goTo(near === start && Math.abs(by) > 50 ? start - Math.sign(by) : near)
            setTimeout(() => {
                delete rail.dataset.dragging
                drag.current = null
            }, 450)
        },
        onPointerCancel: () => {
            delete railRef.current.dataset.dragging
            drag.current = null
        },
        // The click that ends a drag must not select a panel
        onClickCapture: (event) => {
            if (drag.current?.moved) event.stopPropagation()
        },
        onDragStart: (event) => event.preventDefault(),
    }

    return { railRef, active, goTo, handlers }
}

const fullName = (artist) => artist.name.join(' ')

function ArtistPanel({ artist, isActive, near, onSelect }) {
    const { photo, art, scale } = artist
    return (
        <li className={styles.panel} data-panel data-art={art} data-active={isActive || undefined} style={{ '--size': scale || 1, '--ratio': photo ? photo.height / photo.width : 4 / 3 }}>
            <button type="button" onClick={onSelect} aria-label={`Show ${fullName(artist)}`} aria-current={isActive || undefined}>
                <span className={styles.panelShape}>
                    <Backdrop art={art} className={styles.panelArt} spin={styles.spin} />
                </span>
                <span className={styles.panelName} aria-hidden="true">
                    {artist.name[0]}
                </span>
                <span className={styles.panelPhoto}>
                    {photo ? (
                        <Image src={photo.src} width={photo.width} height={photo.height} alt="" sizes="(max-width: 720px) 80vw, 520px" className={styles.cutout} loading={near ? 'eager' : 'lazy'} draggable={false} />
                    ) : (
                        <>
                            <Silhouette id={artist.id} className={styles.silhouette} />
                            <span className={styles.missing}>Photo needed</span>
                        </>
                    )}
                </span>
            </button>
        </li>
    )
}

/** Artists of earlier editions as one long paper collage that is scrolled sideways. */
export default function PreviousArtists() {
    const sectionRef = useRef(null)
    const live = useInView(sectionRef, { margin: '100px' })
    // All photos load a little before the section arrives, so none is missing when the collage is moved
    const near = useInView(sectionRef, { margin: '900px', once: true })
    const count = previousArtists.length
    const { railRef, active, goTo, handlers } = useCollageRail(count)

    // The collage turns by itself and swings back at either end. It waits for keyboard focus, a held mouse or
    // finger, off screen, and always for reduced motion
    const [playing, setPlaying] = useState(true)
    const [held, setHeld] = useState(false)
    const [focused, setFocused] = useState(false)
    const inFront = useInView(sectionRef, { amount: 0.45 })
    const running = playing && inFront && !held && !focused
    const direction = useRef(1)
    useEffect(() => {
        if (!running || prefersStill()) return undefined
        const timer = setTimeout(() => {
            if (active === count - 1) direction.current = -1
            if (active === 0) direction.current = 1
            goTo(active + direction.current)
        }, STAY)
        return () => clearTimeout(timer)
    }, [running, active, count, goTo])

    // Left and right arrow keys turn to the next artist from anywhere in the collage or its controls
    const onKeyDown = (event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
        if (!step || event.altKey || event.ctrlKey || event.metaKey) return
        event.preventDefault()
        const next = Math.max(0, Math.min(count - 1, active + step))
        goTo(next)
        if (railRef.current.contains(event.target)) railRef.current.querySelectorAll('[data-panel] button')[next].focus({ preventScroll: true })
    }

    // The papers fan out first, then one thing after the other
    useStageIn(sectionRef, (tl, section) => {
        gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 80%', once: true }, defaults: { ease: 'power3.out', duration: 0.7 } })
            .from('[data-sheets]', { y: 90, duration: 0.9 }, 0)
            .from('[data-under]', { rotate: 0, x: 0, y: 0, duration: 1, stagger: 0.1, ease: 'back.out(1.8)' }, 0.3)
            .from('[data-tape]', { scaleX: 0, autoAlpha: 0, duration: 0.35, stagger: 0.12 }, 0.6)
            .from('[data-memory-line]', { yPercent: 110, duration: 0.8, stagger: 0.12 }, 0)
            .from('[data-rail-in]', { x: 220, autoAlpha: 0, duration: 1.1 }, 0.25)
            .from('[data-memory-sub]', { y: 16, autoAlpha: 0, stagger: 0.12 }, 0.5)
    })

    return (
        <section ref={sectionRef} id="past-artists" aria-labelledby="past-artists-title" className={styles.previous} data-live={live || undefined}>
            <div className={styles.sheets} data-sheets>
                <i className={styles.under} data-under aria-hidden="true" />
                <i className={styles.under} data-under aria-hidden="true" />
                <div
                    className={styles.sheet}
                    onKeyDown={onKeyDown}
                    onPointerDown={() => setHeld(true)}
                    onPointerUp={() => setHeld(false)}
                    onPointerCancel={() => setHeld(false)}
                    onPointerLeave={() => setHeld(false)}
                    onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
                    onBlur={() => setFocused(false)}
                >
                    <div className={styles.sheetPrint} aria-hidden="true">
                        <Doodle kind="star" />
                    </div>
                    <header className={styles.memory}>
                        <h2 id="past-artists-title" className={styles.memoryTitle}>
                            {['Legends', 'were here'].map((line) => (
                                <span key={line}>
                                    <span data-memory-line>{line}</span>{' '}
                                </span>
                            ))}
                        </h2>
                        <p data-memory-sub>Iconic performances. Unforgettable nights. Timeless memories.</p>
                    </header>

                    <div className={styles.railWrap} data-rail-in>
                        <ul ref={railRef} className={styles.rail} aria-label="Previous artists" {...handlers}>
                            {previousArtists.map((artist, index) => (
                                <ArtistPanel key={artist.id} artist={artist} isActive={index === active} near={near} onSelect={() => goTo(index)} />
                            ))}
                            <li className={styles.railEnd} aria-hidden="true">
                                <span>
                                    ’27<b>?</b>
                                </span>
                            </li>
                        </ul>
                    </div>

                    <div className={styles.captions} data-memory-sub>
                        {/* All captions share one place, so changing the artist never moves the page */}
                        <div className={styles.captionStack} aria-live={running ? 'off' : 'polite'}>
                            {previousArtists.map((artist, index) => (
                                <div key={artist.id} className={styles.caption} data-active={index === active || undefined}>
                                    <h3>
                                        {artist.name.map((part) => (
                                            <span key={part}>{part} </span>
                                        ))}
                                    </h3>
                                    <p>{artist.text}</p>
                                    {artist.year && (
                                        <p className={styles.year}>
                                            <Badge />
                                            <span className="sr-only">Anwesha </span>
                                            <span>{artist.year}</span>
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className={styles.controls}>
                            <button type="button" className={styles.arrow} onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous artist">
                                <ArrowLeft size={22} aria-hidden="true" />
                            </button>
                            <div className={styles.records}>
                                {previousArtists.map((artist, index) =>
                                    index === active ? (
                                        // The record that is playing is also the pause button
                                        <button key={artist.id} type="button" className={styles.playing} onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the slideshow' : 'Play the slideshow'}>
                                            {playing ? <Doodle kind="vinyl" className={styles.spin} /> : <Play size={18} aria-hidden="true" />}
                                        </button>
                                    ) : (
                                        <button key={artist.id} type="button" onClick={() => goTo(index)} aria-label={fullName(artist)}>
                                            <Doodle kind="vinyl" />
                                        </button>
                                    )
                                )}
                            </div>
                            <button type="button" className={styles.arrow} onClick={() => goTo(active + 1)} disabled={active === count - 1} aria-label="Next artist">
                                <ArrowRight size={22} aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div className={styles.strip}>
                        <p className="sr-only">They played here too: {alsoOnThisStage.join(', ')}</p>
                        <div className={styles.stripRun} aria-hidden="true">
                            {[0, 1].map((copy) => (
                                <span key={copy}>
                                    {[0, 1, 2].map((turn) => (
                                        <span key={turn}>
                                            <i>They played here too</i>
                                            {alsoOnThisStage.map((name) => (
                                                <b key={name}>
                                                    <Doodle kind="star" />
                                                    {name}
                                                </b>
                                            ))}
                                        </span>
                                    ))}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
                <i className={styles.tape} data-tape aria-hidden="true" />
                <i className={styles.tape} data-tape aria-hidden="true" />
            </div>
        </section>
    )
}
