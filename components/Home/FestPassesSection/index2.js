import React, { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ArrowRight } from 'lucide-react'
import { PASS_COPY, describeDays, formatINR, passName } from '../../../lib/fest'
import { useCatalogAutoRefresh, useFestCatalog } from '../../../lib/useFestCatalog'
import { validDaysOf } from '../../Passes/DayCoverage'
import { magnetic } from '../shared/magnetic'
import StageCurtains from './StageCurtains'
import styles from './FestPassesSection.module.css'

const SWAGS = [0, 1, 2, 3]
const FOOTLIGHTS = Array.from({ length: 11 }, (_, i) => i)
const BEAMS = [styles.beamAmber, styles.beamMagenta, styles.beamBlue]
const DAY_WORDS = { 1: 'One day', 2: 'Two days', 3: 'All three days' }

// Warm dust floating through the spotlight
const MOTES = [
    { left: '24%', top: '34%', size: 3, dur: 4.8, delay: 0.2 },
    { left: '35%', top: '58%', size: 4, dur: 5.6, delay: 0.8 },
    { left: '46%', top: '26%', size: 3, dur: 5.1, delay: 0.4 },
    { left: '55%', top: '64%', size: 4, dur: 6.0, delay: 1.1 },
    { left: '64%', top: '38%', size: 3, dur: 4.9, delay: 0.6 },
    { left: '74%', top: '54%', size: 4, dur: 5.4, delay: 1.4 },
]

/** Gold headline split into letters so each one can take the stage on its own. */
function MarqueeText({ lines }) {
    return (
        <p className={styles.marquee} aria-label={lines.join(' ')}>
            {lines.map((line) => (
                <span key={line} className={styles.marqueeLine} aria-hidden="true">
                    {line.split(' ').map((word) => (
                        <span key={word} className={styles.marqueeWord}>
                            {word.split('').map((letter, i) => (
                                <span key={i} className={styles.letter} data-letter>
                                    {letter}
                                </span>
                            ))}
                        </span>
                    ))}
                </span>
            ))}
        </p>
    )
}

/** Red and gold swag with its rope and tassel; repeated across the top of the stage. */
function Valance() {
    return (
        <div className={styles.valance} data-valance aria-hidden="true">
            <svg width="0" height="0" className={styles.defs}>
                <defs>
                    <linearGradient id="swagVelvet" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="#3c050b" />
                        <stop offset="0.7" stopColor="#8d101c" />
                        <stop offset="1" stopColor="#5a0811" />
                    </linearGradient>
                    <linearGradient id="swagGold" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0" stopColor="#8f611b" />
                        <stop offset="0.5" stopColor="#f6d989" />
                        <stop offset="1" stopColor="#8f611b" />
                    </linearGradient>
                </defs>
            </svg>
            {SWAGS.map((i) => (
                <svg key={i} viewBox="0 0 360 118" className={styles.swag}>
                    <path d="M0,0 H360 V26 Q180,150 0,26 Z" fill="url(#swagVelvet)" />
                    <path d="M0,10 Q180,104 360,10 M0,0 Q180,66 360,0" fill="none" stroke="#2a0307" strokeOpacity="0.7" strokeWidth="5" />
                    <path d="M0,26 Q180,150 360,26" fill="none" stroke="url(#swagGold)" strokeWidth="5" />
                    <path d="M0,0 V58 M360,0 V58" stroke="#e2b557" strokeWidth="7" />
                    <path d="M-9,56 H9 L6,92 H-6 Z M351,56 H369 L366,92 H354 Z" fill="#d19c3a" />
                </svg>
            ))}
        </div>
    )
}

/** One podium per pass the backend is selling. Nothing here is assumed. */
function Podium({ pass, reduceMotion, onSelectPass }) {
    const days = validDaysOf(pass)
    const count = days.length
    return (
        <motion.li
            data-podium
            className={styles.podium}
            style={{ '--step': count }}
            whileHover={reduceMotion ? undefined : { y: -8 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
            <span className={styles.podiumNumber} data-podium-num aria-hidden="true">
                {count}
            </span>
            <span className={styles.podiumTop} aria-hidden="true" />
            <div className={styles.podiumBlock}>
                <h3 className={styles.podiumTitle}>{DAY_WORDS[count] || passName(pass.tier, pass.label)}</h3>
                <p className={styles.podiumDays}>{describeDays(days)}</p>
                {PASS_COPY[pass.tier]?.blurb && <p className={styles.podiumDesc}>{PASS_COPY[pass.tier].blurb}</p>}
                <div className={styles.podiumFooter}>
                    {Number.isFinite(Number(pass.price)) && (
                        <span className={styles.podiumPrice}>{formatINR(pass.price)}</span>
                    )}
                    <Link
                        href={`/anweshapass?tier=${encodeURIComponent(pass.tier)}#passes`}
                        className={styles.pillBtn}
                        onClick={(e) => {
                            // Opening in a new tab carries the tier in the URL instead.
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                            onSelectPass?.(pass.tier)
                        }}
                        aria-label={`Get the ${passName(pass.tier, pass.label)}`}
                    >
                        Get pass
                    </Link>
                </div>
            </div>
        </motion.li>
    )
}

/**
 * Fest Passes, staged as a theatre. One status, taken from the fest catalog API, decides
 * what stands on stage, so "drop soon" and "live" can never appear together:
 *
 *   loading - curtains closed     soon - PASSES DROP SOON, nothing to buy
 *   error   - retry               live - PASSES ARE LIVE, GRAB NOW and the real passes
 *
 * `onSelectPass(tier)` is for pages that hold the checkout themselves: there the link does
 * not remount the page, so the choice has to be handed over directly.
 */
export default function FestPassesSection({ onSelectPass }) {
    const sectionRef = useRef(null)
    const curtainsRef = useRef(null)
    const reduceMotion = useReducedMotion()
    const { loading, error, refresh, passesLive, passes, startingPrice } = useFestCatalog()

    const status = loading ? 'loading' : passesLive ? 'live' : error ? 'error' : 'soon'
    useCatalogAutoRefresh(status !== 'live')

    // Close the curtains before the section is reached; each status then opens them once.
    useEffect(() => {
        if (reduceMotion) {
            curtainsRef.current?.set(1)
            return undefined
        }
        const section = sectionRef.current
        curtainsRef.current?.set(0)
        if (status === 'loading') return undefined

        let observer
        let follow
        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
            tl.add(() => curtainsRef.current?.to(1), 0)
                .from('[data-valance]', { yPercent: -40, duration: 0.9 }, 0)
                .from('[data-passes-header]', { y: 20, autoAlpha: 0, duration: 0.7 }, 0.5)

            if (status === 'soon') {
                // Two follow-spots search the stage, meet, and light the announcement.
                tl.from('[data-spot="a"]', { xPercent: -46, yPercent: 14, autoAlpha: 0, duration: 1.5, ease: 'power2.inOut' }, 0.35)
                    .from('[data-spot="b"]', { xPercent: 46, yPercent: -10, autoAlpha: 0, duration: 1.5, ease: 'power2.inOut' }, 0.35)
                    .from('[data-crowd]', { yPercent: 60, duration: 1.1 }, 0.7)
            }
            if (status === 'live') {
                tl.from('[data-beam]', { scaleY: 0, autoAlpha: 0, transformOrigin: '50% 0%', duration: 0.8, stagger: 0.12 }, 0.5)
                    .from('[data-podium]', { y: 90, autoAlpha: 0, duration: 0.8, stagger: 0.12 }, 0.7)
                    .from('[data-podium-num]', { y: 46, autoAlpha: 0, duration: 0.7, stagger: 0.13, ease: 'back.out(1.6)' }, 0.9)
            }
            if (status !== 'error') {
                tl.from('[data-letter]', { yPercent: -70, rotationX: 80, autoAlpha: 0, duration: 0.8, stagger: 0.035, ease: 'back.out(1.5)' }, 0.7)
            }
            tl.from('[data-footlight]', { opacity: 0.12, duration: 0.3, stagger: { each: 0.05, from: 'center' } }, 1)
                .from('[data-passes-late]', { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 1.1)

            // Ambient life: runs only while the stage is on screen.
            const ambient = gsap.timeline({ paused: true })
            gsap.utils.toArray('[data-mote]').forEach((mote, i) => {
                ambient.fromTo(
                    mote,
                    { y: 12, opacity: 0.1 },
                    { y: -26, opacity: 0.75, duration: MOTES[i].dur, repeat: -1, yoyo: true, ease: 'sine.inOut' },
                    MOTES[i].delay
                )
            })
            if (status === 'live') {
                ambient.to('[data-beam-sway]', { rotation: (i) => (i % 2 ? 4 : -4), duration: 4.5, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.6 }, 0)
            }

            // Someone in the booth: the follow-spots chase the mouse, one a beat behind.
            if (status === 'soon') {
                const spots = gsap.utils.toArray('[data-spot-follow]').map((el, i) => ({
                    x: gsap.quickTo(el, 'x', { duration: 0.7 + i * 0.5, ease: 'power3.out' }),
                    y: gsap.quickTo(el, 'y', { duration: 0.7 + i * 0.5, ease: 'power3.out' }),
                }))
                follow = (e) => {
                    if (e.pointerType !== 'mouse') return
                    const r = section.getBoundingClientRect()
                    const dx = e.type === 'pointerleave' ? 0 : e.clientX - r.left - r.width / 2
                    const dy = e.type === 'pointerleave' ? 0 : e.clientY - r.top - r.height * 0.36
                    spots.forEach((spot, i) => {
                        spot.x(dx * (0.62 - i * 0.24))
                        spot.y(dy * (0.42 - i * 0.16))
                    })
                }
                section.addEventListener('pointermove', follow, { passive: true })
                section.addEventListener('pointerleave', follow)
            }

            observer = new IntersectionObserver(
                (entries) => {
                    const { isIntersecting } = entries[entries.length - 1]
                    if (isIntersecting) {
                        tl.play()
                        ambient.play()
                    } else {
                        ambient.pause()
                    }
                },
                { threshold: 0.12 }
            )
            observer.observe(section)
        }, sectionRef)

        return () => {
            observer?.disconnect()
            section.removeEventListener('pointermove', follow)
            section.removeEventListener('pointerleave', follow)
            ctx.revert()
        }
    }, [reduceMotion, status])

    return (
        <section
            ref={sectionRef}
            id="fest-passes"
            className={styles.section}
            data-status={status}
            aria-labelledby="fest-passes-heading"
        >
            <div className={styles.stage}>
                {/* Back wall and lighting */}
                <div className={styles.backdrop} aria-hidden="true" />
                {status === 'soon' && (
                    <div className={styles.spots} aria-hidden="true">
                        <span className={styles.spotPivot} data-spot-follow>
                            <span className={styles.spot} data-spot="a" />
                        </span>
                        <span className={styles.spotPivot} data-spot-follow>
                            <span className={styles.spot} data-spot="b" />
                        </span>
                    </div>
                )}
                {status === 'live' && (
                    <div className={styles.beams} aria-hidden="true">
                        {BEAMS.map((beam, i) => (
                            <span key={i} data-beam-sway className={styles.beamPivot}>
                                <span data-beam className={`${styles.beam} ${beam}`} />
                            </span>
                        ))}
                    </div>
                )}
                {!reduceMotion && (
                    <div className={styles.motes} aria-hidden="true">
                        {MOTES.map((mote) => (
                            <span
                                key={mote.left}
                                data-mote
                                className={styles.mote}
                                style={{ left: mote.left, top: mote.top, width: mote.size, height: mote.size }}
                            />
                        ))}
                    </div>
                )}

                <StageCurtains ref={curtainsRef} />
                <Valance />

                <div className={styles.inner}>
                    <header className={styles.header} data-passes-header>
                        <h2 id="fest-passes-heading" className={styles.heading}>
                            FEST PASSES
                        </h2>
                        <p className={styles.subtitle}>THREE DAYS OF ANWESHA, YOUR PICK</p>
                    </header>

                    <div className={styles.act} aria-live="polite">
                        {status === 'loading' && <p className={styles.note}>Checking fest passes…</p>}

                        {status === 'error' && (
                            <div className={styles.errorBox}>
                                <p className={styles.note}>We could not check pass availability just now.</p>
                                <button type="button" className={styles.pillBtn} onClick={refresh}>
                                    Try again
                                </button>
                            </div>
                        )}

                        {status === 'soon' && <MarqueeText lines={['PASSES', 'DROP SOON']} />}

                        {status === 'live' && (
                            <>
                                <MarqueeText lines={['PASSES ARE LIVE']} />
                                <div className={styles.liveCta} data-passes-late>
                                    <Link href="/anweshapass#passes" className={styles.grabBtn} {...magnetic}>
                                        GRAB NOW
                                        <ArrowRight size={22} strokeWidth={2.4} aria-hidden="true" />
                                    </Link>
                                    {startingPrice !== null && (
                                        <span className={styles.fromPrice}>From {formatINR(startingPrice)}</span>
                                    )}
                                </div>
                                <ul className={styles.podiums}>
                                    {passes.map((pass) => (
                                        <Podium key={pass.tier} pass={pass} reduceMotion={reduceMotion} onSelectPass={onSelectPass} />
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                </div>

                {status === 'soon' && (
                    <svg className={styles.crowd} data-crowd viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                        {Array.from({ length: 34 }, (_, i) => {
                            const x = i * 36 + ((i * 17) % 13)
                            const y = 62 + ((i * 29) % 26)
                            const arm = i % 4 === 1 ? 1 : i % 7 === 3 ? -1 : 0
                            return (
                                <g key={i}>
                                    <circle cx={x} cy={y} r="11" />
                                    <path d={`M${x - 24},124 Q${x - 23},${y + 15} ${x},${y + 13} Q${x + 23},${y + 15} ${x + 24},124 Z`} />
                                    {arm !== 0 && (
                                        <path
                                            d={`M${x + arm * 15},${y + 24} Q${x + arm * 27},${y - 2} ${x + arm * 19},${y - 38}`}
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="7"
                                            strokeLinecap="round"
                                        />
                                    )}
                                </g>
                            )
                        })}
                    </svg>
                )}

                {/* Stage lip and footlights */}
                <div className={styles.lip} aria-hidden="true">
                    {FOOTLIGHTS.map((i) => (
                        <span key={i} className={styles.footlight} data-footlight />
                    ))}
                </div>
            </div>

            <div className={styles.apron}>
                {status === 'soon' && (
                    <p className={styles.subnote} data-passes-late>
                        Choose 1, 2 or all 3 days. Every pass includes Day 3.
                    </p>
                )}
                <div className={styles.bottomBar} data-passes-late>
                    <div className={styles.bottomCopy}>
                        <h3 className={styles.bottomHeading}>Coming with your college?</h3>
                        <p className={styles.bottomText}>
                            One leader signs everyone up, picks passes and stays, and pays through a private link.
                        </p>
                    </div>
                    <Link href="/anweshapass#teams" className={`${styles.pillBtn} ${styles.pillBtnLarge}`}>
                        Register a group
                    </Link>
                </div>
            </div>
        </section>
    )
}
