import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { MarbleButton } from '../shared/HomePrimitives'
import styles from './Merchandise.module.css'

const clamp = gsap.utils.clamp

/** Wire hanger; its shoulders disappear inside the garment. */
function Hanger() {
    return (
        <svg className={styles.hanger} viewBox="0 0 200 92" aria-hidden="true">
            <path
                d="M100 58 V40 C100 32 112 32 112 21 A12.5 12.5 0 1 0 87 19 M100 58 L14 90 M100 58 L186 90"
                fill="none"
                stroke="#e8c071"
                strokeWidth="5"
                strokeLinecap="round"
            />
        </svg>
    )
}

function Hoodie() {
    return (
        <div className={styles.hoodie}>
            <img
                src="/home27/merchandise/hoodie-cream.webp"
                alt="Anwesha official cream hoodie"
                className={styles.hoodieImg}
                loading="lazy"
                draggable={false}
            />
            <div className={styles.hoodiePrint} aria-hidden="true">
                <img src="/home27/merchandise/hoodie-graphic-400.webp" alt="" className={styles.hoodieGraphic} loading="lazy" />
                <span className={styles.hoodieBrand}>Anwesha</span>
                <span className={styles.hoodieEd}>15th ED</span>
                <span className={styles.hoodieYear}>2027</span>
            </div>
        </div>
    )
}

const Tee = ({ src, alt }) => <img src={src} alt={alt} className={styles.tee} loading="lazy" draggable={false} />

// `mass` makes the heavy hoodie answer more slowly than the tees.
const RACK = [
    { key: 'black', className: styles.hangLeft, mass: 1, item: <Tee src="/home27/merchandise/tshirt-black-600.webp" alt="Anwesha Palingenesis Reverie black t-shirt" /> },
    { key: 'hoodie', className: styles.hangCenter, mass: 1.7, item: <Hoodie /> },
    { key: 'blue', className: styles.hangRight, mass: 1.1, item: <Tee src="/home27/merchandise/tshirt-blue-600.webp" alt="Anwesha Palingenesis Reverie blue t-shirt" /> },
]

/**
 * Official Merchandise. The festival's own sun rises behind a clothes rail; the garments
 * hang from it as small pendulums, pushed by scrolling and by the mouse brushing past.
 */
export default function MerchandiseSection() {
    const sectionRef = useRef(null)

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
        gsap.registerPlugin(ScrollTrigger)
        const section = sectionRef.current
        const cleanups = []

        const ctx = gsap.context(() => {
            gsap.fromTo(
                '[data-merch-sun]',
                { yPercent: () => (window.innerWidth > 900 ? 34 : 14) },
                { yPercent: () => (window.innerWidth > 900 ? -6 : -8), ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true } }
            )
            const scrollTrigger = { trigger: section, start: 'top 68%', once: true }
            gsap.from('[data-merch-line]', { yPercent: 105, duration: 1.1, stagger: 0.1, ease: 'power4.out', scrollTrigger })
            gsap.from('[data-merch-copy]', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1, delay: 0.25, ease: 'power3.out', scrollTrigger })
        }, sectionRef)
        cleanups.push(() => ctx.revert())

        const hangs = gsap.utils.toArray(section.querySelectorAll('[data-merch-hang]')).map((el, i) => ({
            el,
            mass: RACK[i].mass,
            angle: 0,
            speed: 0,
            push: 0,
            set: gsap.quickSetter(el, 'rotation', 'deg'),
        }))

        let visible = false
        let arrived = false
        let lastScroll = window.scrollY
        const observer = new IntersectionObserver(
            (entries) => {
                visible = entries[entries.length - 1].isIntersecting
                lastScroll = window.scrollY
                if (visible && !arrived) {
                    arrived = true
                    // Wheeled in along the rail, so they arrive swinging.
                    gsap.from(
                        hangs.map((h) => h.el),
                        { x: () => window.innerWidth * 0.6, duration: 1.5, stagger: 0.09, ease: 'power3.out', clearProps: 'x' }
                    )
                    hangs.forEach((h) => {
                        h.angle = 13
                    })
                }
            },
            { rootMargin: '0px 0px -12% 0px' }
        )
        observer.observe(section)

        const tick = (_, deltaMs) => {
            if (!visible) return
            const dt = Math.min(deltaMs / 1000, 0.033)
            const scrolled = clamp(-90, 90, window.scrollY - lastScroll)
            lastScroll = window.scrollY
            hangs.forEach((h, i) => {
                const force = (h.push + scrolled * (i % 2 ? -5 : 5)) / h.mass
                h.push = 0
                h.speed += force - (h.angle * 26 + h.speed * 1.5) * dt
                h.speed = clamp(-110, 110, h.speed)
                h.angle = clamp(-17, 17, h.angle + h.speed * dt)
                if (Math.abs(h.angle) + Math.abs(h.speed) > 0.02) h.set(h.angle)
            })
        }
        gsap.ticker.add(tick)
        hangs.forEach((h) => {
            const brush = (e) => {
                if (e.pointerType === 'mouse') h.push += clamp(-14, 14, -e.movementX * 0.9)
            }
            h.el.addEventListener('pointermove', brush, { passive: true })
            cleanups.push(() => h.el.removeEventListener('pointermove', brush))
        })
        cleanups.push(() => {
            observer.disconnect()
            gsap.ticker.remove(tick)
            const els = hangs.map((h) => h.el)
            gsap.killTweensOf(els)
            gsap.set(els, { clearProps: 'transform' })
        })

        return () => cleanups.forEach((fn) => fn())
    }, [])

    return (
        <section ref={sectionRef} id="merch" className={styles.section} aria-labelledby="merch-heading">
            <div className={styles.floor} aria-hidden="true" />

            <div className={styles.inner}>
                <h2 id="merch-heading" className={styles.heading} aria-label="Official Merchandise">
                    <span className={styles.lineMask} aria-hidden="true">
                        <span data-merch-line>OFFICIAL</span>
                    </span>
                    <span className={styles.lineMask} aria-hidden="true">
                        <span data-merch-line>MERCHANDISE</span>
                    </span>
                </h2>

                <div className={styles.rack}>
                    <div className={styles.sun} data-merch-sun aria-hidden="true" />
                    <span className={styles.rail} aria-hidden="true" />
                    {RACK.map(({ key, className, item }) => (
                        <div key={key} className={`${styles.hang} ${className}`} data-merch-hang>
                            <Hanger />
                            {item}
                        </div>
                    ))}
                </div>

                <div className={styles.copy}>
                    <h3 className={styles.subheading} data-merch-copy>
                        Own the Unforgettable Experience
                    </h3>
                    <p className={styles.body} data-merch-copy>
                        The designs are a fusion of elegance and innovation, capturing the true spirit of Anwesha. T-shirts
                        are made of supreme quality with GSM 200 and 100% cotton, ensuring maximum comfort and durability.
                        Hoodies are made from Premium Quality Woven Cotton with 350+ GSM cloth.
                    </p>
                    <div className={styles.cta} data-merch-copy>
                        <MarbleButton size="sm" disabled>
                            COMING SOON
                        </MarbleButton>
                    </div>
                </div>
            </div>
        </section>
    )
}
