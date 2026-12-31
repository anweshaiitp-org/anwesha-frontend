import { useRef } from 'react'
import Image from 'next/image'
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import gsap from 'gsap'
import useStageIn from '../useStageIn'
import { Backdrop, Doodle, Silhouette, Streamers } from './LineupArt'
import { upcomingArtists } from './lineupData'
import styles from './Lineup.module.css'

const RIMS = { sun: '#ff9826', burst: '#ff5c9c', dots: '#35c9c4' }
const SOFT = { stiffness: 60, damping: 18, mass: 0.6 }

/** One word of the headline. It lights up during its own share of the scroll. The CSS keeps it lit for reduced motion. */
function LitWord({ progress, from, to, children }) {
    const opacity = useTransform(progress, [from, to], [0.2, 1])
    return <motion.span style={{ opacity }}>{children}</motion.span>
}

function Figure({ artist }) {
    const { id, name, photo, teaser, silhouette, art } = artist
    const known = Boolean(name)
    return (
        <li className={styles.figure} data-art={art} data-figure>
            <div className={styles.figureArt} data-figure-art>
                <Backdrop art={art} className={styles.figureShape} spin={styles.spin} />
            </div>
            {!known && (
                <span className={styles.question} aria-hidden="true">
                    <span data-figure-question>?</span>
                </span>
            )}
            <div className={styles.figureBody}>
                <div data-figure-body>
                    {photo ? (
                        <Image src={photo.src} width={photo.width} height={photo.height} alt={known ? name : ''} sizes="(max-width: 720px) 60vw, 420px" className={styles.cutout} />
                    ) : (
                        <Silhouette kind={silhouette} rim={RIMS[art]} id={id} className={styles.silhouette} />
                    )}
                </div>
            </div>
            <p className={styles.placard}>
                <span data-figure-placard>{known ? name : teaser}</span>
            </p>
        </li>
    )
}

/** Anwesha 2027 lineup: nameless figures on a lit stage until the artists are announced. */
export default function UpcomingArtists() {
    const sectionRef = useRef(null)
    const still = useReducedMotion()
    const live = useInView(sectionRef, { margin: '100px' })
    const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start 0.9', 'start 0.15'] })
    const pointerX = useMotionValue(0)
    const pointerY = useMotionValue(0)
    const mx = useSpring(pointerX, SOFT)
    const my = useSpring(pointerY, SOFT)

    useStageIn(sectionRef, (tl, section) => {
        tl.from('[data-lineup-top]', { y: 18, autoAlpha: 0, stagger: 0.12 }, 0.1)
        const reveal = gsap.timeline({
            scrollTrigger: { trigger: section.querySelector('[data-stage]'), start: 'top 80%', once: true },
            defaults: { ease: 'power3.out', duration: 0.9 },
        })
        reveal
            .from('[data-beam]', { opacity: 0, duration: 1.1, stagger: 0.12 }, 0)
            .from('[data-figure-art]', { scale: 0.3, rotate: -40, autoAlpha: 0, stagger: 0.14, ease: 'back.out(1.5)' }, 0.1)
            .from('[data-figure-body]', { yPercent: 70, autoAlpha: 0, stagger: 0.14 }, 0.3)
            .from('[data-figure-question]', { yPercent: 45, scale: 0.5, autoAlpha: 0, stagger: 0.14, ease: 'back.out(2)' }, 0.65)
            .from('[data-figure-placard]', { scaleX: 0, autoAlpha: 0, duration: 0.5, stagger: 0.14 }, 0.95)
            .from('[data-doodle]', { scale: 0, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(2.4)' }, 0.8)
    })

    const onPointerMove = (event) => {
        if (still || event.pointerType === 'touch') return
        const box = sectionRef.current.getBoundingClientRect()
        pointerX.set(((event.clientX - box.left) / box.width - 0.5) * 2)
        pointerY.set(((event.clientY - box.top) / box.height - 0.5) * 2)
    }
    const onPointerLeave = () => {
        pointerX.set(0)
        pointerY.set(0)
    }

    return (
        <motion.section
            ref={sectionRef}
            id="lineup"
            aria-labelledby="lineup-title"
            className={styles.upcoming}
            data-live={live || undefined}
            style={{ '--mx': mx, '--my': my }}
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
        >
            <Streamers className={styles.streamers} />
            <div className={styles.upcomingInner}>
                <div className={styles.upcomingTop}>
                    <p className={styles.label} data-lineup-top>
                        Anwesha ’27 Lineup
                    </p>
                    <p className={styles.tagline} data-lineup-top>
                        Something extraordinary is on its way.
                    </p>
                </div>
                <h2 id="lineup-title" className={styles.bigTitle}>
                    {['The', 'stage', 'awaits'].map((word, i) => (
                        <LitWord key={word} progress={scrollYProgress} from={0.2 + i * 0.22} to={0.5 + i * 0.22}>
                            {word}{' '}
                        </LitWord>
                    ))}
                </h2>
                <div className={styles.stage} data-stage>
                    <div className={styles.beams} aria-hidden="true">
                        {[0, 1, 2, 3].map((beam) => (
                            <span key={beam} data-beam>
                                <i />
                            </span>
                        ))}
                    </div>
                    <div className={styles.doodles} aria-hidden="true">
                        {['star', 'note', 'spark', 'vinyl', 'bolt', 'star'].map((kind, i) => (
                            <span key={i}>
                                <span data-doodle>
                                    <Doodle kind={kind} />
                                </span>
                            </span>
                        ))}
                    </div>
                    <ul className={styles.figures}>
                        {upcomingArtists.map((artist) => (
                            <Figure key={artist.id} artist={artist} />
                        ))}
                    </ul>
                </div>
            </div>
        </motion.section>
    )
}
