import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { drawPass } from '../../lib/anweshaPass'
import { FALLBACK_FEST_DATES, FEST_DAY_NUMBERS, formatDateRange, formatDayDate } from '../../lib/fest'
import { cx } from '../Fest/ui'
import { findDay } from './DayCoverage'
import { PackagePrice, PayButton } from './PassPurchase'
import SoonTicket from './SoonTicket'
import useStageIn from './useStageIn'
import styles from './Passes.module.css'
import soonStyles from './SoonTicket.module.css'

// Sample tickets only: the QR opens this page, it is never an entry code
const SAMPLE = { name: 'Your name', college: 'Your college', id: 'YOUR ANWESHA ID', qr: 'https://anwesha.iitp.ac.in/anweshapass' }
// The light and the dark design of our ticket, side by side
const ART = { 1: '12', 2: '123', 3: '23' }
const LOOK = { 1: 'light', 2: 'night', 3: 'light' }

const shortDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })

/** The real ticket template, valid on one night. */
function NightTicket({ day, date }) {
    const canvasRef = useRef(null)
    useEffect(() => {
        let current = true
        let timer
        const draw = (tries) =>
            drawPass(canvasRef.current, { ...SAMPLE, days: [day], dates: { [day]: shortDate(date) }, art: ART[day], look: LOOK[day] }, { scale: 2, current: () => current })
                .catch((error) => {
                    // A picture or font that failed to load once usually loads the next time
                    if (current && tries > 1) timer = setTimeout(() => draw(tries - 1), 1200)
                    else console.error('[Passes] Could not draw a sample ticket:', error)
                })
        draw(3)
        return () => {
            current = false
            clearTimeout(timer)
        }
    }, [day, date])
    return <canvas ref={canvasRef} width={1040} height={420} aria-hidden="true" />
}

/** Opening of the passes page: three of our own tickets standing in a sector, beside the headline, price and button. Dates come from the catalog when the admin has set them. */
export default function NightsHero({ fest, checkout }) {
    const sectionRef = useRef(null)
    const reduce = useReducedMotion()
    const { packageOpen, packagePrice } = checkout
    const held = Boolean(checkout.heldPass) || checkout.confirmed
    const nights = FEST_DAY_NUMBERS.map((day) => ({ day, date: findDay(fest.festDays, day)?.opens_at || FALLBACK_FEST_DATES[day] }))

    useStageIn(sectionRef, (tl) => {
        tl.from('[data-night-beam]', { scaleY: 0, opacity: 0, duration: 1.1, stagger: 0.12 }, 0)
            .from('[data-night-line]', { yPercent: 110, duration: 0.8, stagger: 0.14 }, 0.1)
            .from('[data-night-sub]', { y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.12 }, 0.6)
            // The tickets start as one pile and open around their shared point. They are never hidden
            .from('[data-night-ticket]', { y: -40, duration: 0.6, stagger: 0.08 }, 0)
            .fromTo('[data-night-fan]', { '--open': 0 }, { '--open': 1, duration: 1.1, ease: 'back.out(1.4)' }, 0.35)
            .from('[data-night-hub]', { scale: 0.6, autoAlpha: 0, duration: 0.6, ease: 'back.out(2)' }, 0.75)
        // Stage lights keep sweeping behind
        gsap.utils.toArray('[data-night-beam]').forEach((beam, index) => {
            const lean = [-46, -20, 18, 44][index]
            const swing = index % 2 ? -7 : 7
            gsap.fromTo(beam, { rotate: lean - swing }, { rotate: lean + swing, duration: 5.5 + index * 0.7, ease: 'sine.inOut', repeat: -1, yoyo: true })
        })
    })

    return (
        <section ref={sectionRef} className={styles.hero} aria-labelledby="nights-title">
            <div className={cx(styles.night, styles.heroNight)} aria-hidden="true">
                <i data-night-beam />
                <i data-night-beam />
                <i data-night-beam />
                <i data-night-beam />
            </div>
            <div className={styles.heroGrid}>
                <header>
                    <h1 id="nights-title" className={styles.heroTitle}>
                        <span>
                            <span data-night-line>Lights low.</span>{' '}
                        </span>
                        <span>
                            <span data-night-line>
                                Volume{' '}
                                <em className={soonStyles.loud}>
                                    high.
                                    <span className={soonStyles.level} aria-hidden="true">
                                        <i />
                                        <i />
                                        <i />
                                        <i />
                                    </span>
                                </em>
                            </span>{' '}
                        </span>
                        <span>
                            <span data-night-line>Go wild.</span>
                        </span>
                    </h1>
                    <p className={styles.heroDate} data-night-sub>
                        {formatDateRange(nights[0].date, nights[2].date)}, IIT Patna
                    </p>
                    <div className={styles.hub} data-night-hub>
                        {held ? (
                            <a href={fest.stayLive ? '#passes' : '/profile'}>See your pass</a>
                        ) : (
                            <>
                                {packageOpen && <PackagePrice price={packagePrice} actualPrice={checkout.pack?.actual_price} className={styles.fee} />}
                                {packageOpen || fest.loading ? (
                                    <p className={styles.note}>{fest.withStay ? 'Pronite, stay and food included' : 'All three Pronite nights included'}</p>
                                ) : (
                                    <p className={soonStyles.tease}>
                                        {(fest.withStay ? ['One pass. ', 'Pronite, stay, food. ', 'Zero FOMO.'] : ['One pass. ', 'Three Pronite nights. ', 'Zero FOMO.']).map((part) => (
                                            <span key={part}>{part}</span>
                                        ))}
                                    </p>
                                )}
                                {packageOpen && !fest.withStay && checkout.isAuth && <p className={styles.note}>You upload your ID after the payment.</p>}
                                {packageOpen ? (
                                    fest.stayLive ? <a href="#passes">Grab now</a> : <PayButton checkout={checkout} label="Grab now" />
                                ) : fest.loading ? (
                                    <p className={styles.hubSoon}>Checking tickets</p>
                                ) : (
                                    <SoonTicket />
                                )}
                            </>
                        )}
                    </div>
                </header>
                <ul className={styles.fan} data-night-fan>
                    {nights.map(({ day, date }) => (
                        <li key={day} className={styles.fanItem} style={{ '--side': day - 2 }}>
                            <div data-night-ticket>
                                <motion.div className={styles.fanTicket} whileHover={reduce ? undefined : { y: '-4%' }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
                                    <NightTicket day={day} date={date} />
                                </motion.div>
                            </div>
                            <span className="sr-only">
                                Night {day}, {formatDayDate(date)}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    )
}
