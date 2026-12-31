import React, { useContext, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AuthContext } from '../../authContext'
import { useCatalogAutoRefresh, useFestCatalog } from '../../../lib/useFestCatalog'
import styles from './PassesDrop.module.css'

const pad = (n) => String(n).padStart(2, '0')

// Biggest unit goes in the dial, the rest in the row under it.
function split(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000))
    const parts = [
        ['day', Math.floor(s / 86400)],
        ['hour', Math.floor(s / 3600) % 24],
        ['minute', Math.floor(s / 60) % 60],
        ['second', s % 60],
    ]
    const first = Math.max(0, parts.findIndex(([, n]) => n > 0))
    const at = s === 0 ? 3 : first
    return { big: parts[at], rest: parts.slice(at + 1) }
}

// The paper bird from the hero, cut along its folds so the wing and tail can move.
const BIRD_PARTS = {
    body: '1494,130 1518,93 1566,111 1627,133 1635,121 1642,134 1661,137 1698,157 1621,175.5 1680,195 1703,182 1712,208 1679,196 1594,214 1531,121',
    tail: '1649,135 1734,33 1698,158 1661,138',
    wing: '1620,175.5 1807,126 1703,184 1679,196',
}

function Bird() {
    const part = (name, className) => (
        <g className={className}>
            <image href="/home27/hero/layer-bird.webp" x="1484" y="24" width="336" height="200" clipPath={`url(#passes-bird-${name})`} />
        </g>
    )
    return (
        <svg className={styles.bird} viewBox="1488 24 326 192" aria-hidden="true">
            <defs>
                {Object.entries(BIRD_PARTS).map(([name, points]) => (
                    <clipPath key={name} id={`passes-bird-${name}`}>
                        <polygon points={points} />
                    </clipPath>
                ))}
            </defs>
            {/* Shows under the wing when it lifts */}
            <path d="M1621 175L1661 138L1697 157L1702 183L1679 195Z" fill="#cf330d" />
            {part('tail', styles.tail)}
            {part('body')}
            {part('wing', styles.wing)}
        </svg>
    )
}

/**
 * Passes banner. Grey and sealed before the drop, full colour once passes are live.
 *
 *   <PassesDrop dropAt="2027-01-15T18:00:00+05:30" />   counts down, then switches by itself
 *   <PassesDrop />                                      "drop soon" with no date yet
 *   <PassesDrop live />                                 live now
 *
 * The switch uses the visitor's clock, so the server must still decide when passes can be bought.
 */
export default function PassesDrop({ dropAt, live, href = '/anweshapass', registerHref = '/userRegister' }) {
    const isAuth = Boolean(useContext(AuthContext)?.isAuth)
    const { passesLive } = useFestCatalog()
    const target = dropAt ? new Date(dropAt).getTime() : NaN
    const hasDate = Number.isFinite(target)
    // Null until mounted, so the server and browser render the same thing first.
    const [now, setNow] = useState(null)
    const stageRef = useRef(null)
    // 'wait': below the fold, not shown yet. 'play': on screen. 'away': shown before, now off screen.
    // Starts empty so the ticket is still visible if scripts never run.
    const [phase, setPhase] = useState('')

    useEffect(() => {
        const stage = stageRef.current
        if (!stage || !('IntersectionObserver' in window)) return undefined
        const observer = new IntersectionObserver(
            ([entry]) => {
                // Enter once a good part shows, leave only when it is fully gone
                if (entry.intersectionRatio >= 0.25) setPhase('play')
                else if (!entry.isIntersecting)
                    setPhase((was) => {
                        if (was === 'play' || was === 'away') return 'away'
                        return entry.boundingClientRect.top > 0 ? 'wait' : 'away'
                    })
            },
            { threshold: [0, 0.25] }
        )
        observer.observe(stage)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (typeof live === 'boolean' || !hasDate) return
        const tick = () => setNow(Date.now())
        tick()
        const id = setInterval(() => {
            tick()
            if (Date.now() >= target) clearInterval(id)
        }, 250)
        return () => clearInterval(id)
    }, [live, hasDate, target])

    const isLive = typeof live === 'boolean' ? live : Boolean(passesLive) || (hasDate && now !== null && now >= target)
    useCatalogAutoRefresh(typeof live !== 'boolean' && !isLive)
    const left = hasDate && now !== null && !isLive ? split(target - now) : null

    return (
        <section className={`${styles.wrap} ${isLive ? styles.live : ''} ${styles[phase] || ''}`} aria-labelledby="passes-title">
            <div className={styles.night} aria-hidden="true">
                <span className={styles.glow} />
                <div className={styles.beams}>
                    <i />
                    <i />
                    <i />
                    <i />
                </div>
                <span className={styles.stars} />
            </div>
            <div ref={stageRef} className={styles.stage}>
                <div className={styles.ticket}>
                    <div className={styles.main}>
                        <span className={styles.sun} aria-hidden="true" />
                        <div className={styles.sprockets} aria-hidden="true" />
                        <div className={styles.copy}>
                            <div aria-live="polite">
                                <h2 id="passes-title" key={String(isLive)} className={styles.title}>
                                    {isLive ? 'Passes are live' : 'Passes drop soon'}
                                </h2>
                            </div>
                            {isLive ? (
                                <p className={styles.note}>Tear off your stub and pick your pass.</p>
                            ) : isAuth ? (
                                <p className={styles.note}>You’re registered. Come back here when they go live.</p>
                            ) : (
                                <p className={styles.note}>
                                    <Link href={registerHref} className={styles.register}>
                                        Register now
                                    </Link>{' '}
                                    so you’re ready when they go live.
                                </p>
                            )}
                        </div>
                        {/* Room for the crowd */}
                        <div aria-hidden="true" />
                        <div className={styles.sprockets} aria-hidden="true" />
                    </div>

                    {/* Outside .main so the hands can rise past the ticket's edge */}
                    <div className={styles.figure} aria-hidden="true">
                        <img src="/home27/hero/passes-crowd-900.webp" alt="" className={styles.crowd} />
                    </div>

                    <div className={styles.stubCell}>
                        {isLive ? (
                            <Link href={href} className={`${styles.stub} ${styles.stubLive}`}>
                                <span className={styles.grab}>Grab now</span>
                            </Link>
                        ) : (
                            <div className={styles.stub}>
                                <div className={styles.dial} role={left ? 'timer' : undefined}>
                                    <span className={styles.sweep} aria-hidden="true" />
                                    <span className={`${styles.count} ${left ? '' : styles.countWord}`}>
                                        {left ? left.big[1] : hasDate ? '' : 'Soon'}
                                    </span>
                                </div>
                                {left && (
                                    <p className={styles.units}>
                                        <b>
                                            {left.big[0]}
                                            {left.big[1] === 1 ? '' : 's'}
                                        </b>
                                        {left.rest.length > 0 && (
                                            <span>{left.rest.map(([u, n]) => `${pad(n)}${u[0]}`).join(' ')}</span>
                                        )}
                                    </p>
                                )}
                            </div>
                        )}
                        <Bird />
                    </div>
                </div>

                {isLive && (
                    <div className={styles.chips} aria-hidden="true">
                        {Array.from({ length: 18 }, (_, i) => (
                            <i key={i} style={{ '--i': i }} />
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}