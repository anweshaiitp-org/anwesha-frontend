import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ArrowRight } from 'lucide-react'
import { FORM_TYPE_LABEL, TEAM_SIZE } from '../../lib/fest'
import useStageIn from './useStageIn'
import styles from './Passes.module.css'

// Loaded when the pointer or keyboard reaches the posters, so it is there by the click
const loadRequest = () => import('./TeamRequestModal')
const TeamRequestModal = dynamic(loadRequest, { ssr: false })

const TEAM_TYPES = [
    {
        type: 'CONTINGENT',
        title: 'Contingent',
        tagline: 'Your college’s full delegation, playing across many events.',
        facts: [
            ['Leader', 'One leader manages everyone from a private portal'],
            ['Every member gets', '3-day pass and accommodation, both required'],
            ['Events', 'Any events, free for members'],
            ['Payment', 'Nothing to pay online. Your college settles with the Anwesha team'],
        ],
        steps: [
            'Send a request for your college.',
            'We contact you and send your private link.',
            'The leader signs up first, then members join on the same link.',
            'The leader confirms the members and enters them in events.',
        ],
        cta: 'Request a contingent link',
    },
]

function TeamPoster({ entry, onRequest }) {
    const reduce = useReducedMotion()
    const { min } = TEAM_SIZE[entry.type]
    return (
        <li className={styles.poster} data-team-poster>
            <div className={styles.posterTop}>
                <div>
                    <h3 className={styles.posterTitle}>{entry.title}</h3>
                    <p className={styles.posterTag}>{entry.tagline}</p>
                </div>
                <p className={styles.minimum}>
                    <strong data-team-min>{min}+</strong>
                    <span>members needed</span>
                </p>
            </div>
            <dl className={styles.posterFacts}>
                {entry.facts.map(([label, value]) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <h4 className={styles.stepsTitle}>How it works</h4>
            <div className={styles.steps} data-team-steps>
                <span className={styles.thread} data-team-thread aria-hidden="true" />
                <ol>
                    {entry.steps.map((step) => (
                        <li key={step}>{step}</li>
                    ))}
                </ol>
            </div>
            <motion.button
                type="button"
                className={styles.posterBtn}
                onClick={onRequest}
                whileHover={reduce ? undefined : { y: -3 }}
                whileTap={reduce ? undefined : { scale: 0.98 }}
            >
                {entry.cta}
                <ArrowRight size={18} aria-hidden="true" />
            </motion.button>
        </li>
    )
}

function LeaderPortals({ memberships }) {
    return (
        <div className={styles.portals}>
            <h3>Your leader portal</h3>
            <ul>
                {memberships.map((membership) => (
                    <li key={membership.form_id}>
                        <p>
                            <strong>{membership.title || membership.form_id}</strong>
                            <span>
                                {[FORM_TYPE_LABEL[membership.form_type] || membership.form_type, membership.target_college].filter(Boolean).join(', ')}
                            </span>
                        </p>
                        <Link href={`/portal/${encodeURIComponent(membership.form_id)}`} className={styles.pay}>
                            Open portal
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default function TeamsSection({ memberships = [] }) {
    const sectionRef = useRef(null)
    const [requesting, setRequesting] = useState(false)

    useStageIn(sectionRef, (tl, section) => {
        tl.from('[data-team-head]', { y: 24, autoAlpha: 0 }, 0)
            .from('[data-team-poster]', { y: 80, rotate: -3, autoAlpha: 0, duration: 0.9, stagger: 0.15 }, 0.1)
            .from('[data-team-min]', { scale: 0.3, autoAlpha: 0, stagger: 0.15, ease: 'back.out(2.2)' }, 0.55)
        // The thread is drawn down the steps as they are read
        section.querySelectorAll('[data-team-steps]').forEach((list) => {
            gsap.fromTo(
                list.querySelector('[data-team-thread]'),
                { scaleY: 0 },
                { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 85%', end: 'bottom 60%', scrub: 0.4 } }
            )
        })
    })

    return (
        <section ref={sectionRef} id="teams" aria-labelledby="teams-title" className={styles.teams}>
            <div className={styles.inner}>
                <header className={styles.header} data-team-head>
                    <h2 id="teams-title" className={styles.heading}>
                        Come with your college
                    </h2>
                    <p className={styles.subtitle}>As a contingent</p>
                </header>

                {memberships.length > 0 && <LeaderPortals memberships={memberships} />}

                <ul className={styles.posters} onPointerEnter={loadRequest} onFocus={loadRequest}>
                    {TEAM_TYPES.map((entry) => (
                        <TeamPoster key={entry.type} entry={entry} onRequest={() => setRequesting(true)} />
                    ))}
                </ul>
                <p className={styles.teamNote}>
                    Every person needs an Aadhaar card and a college ID. A fee receipt or bonafide certificate also works as the college document.
                </p>
            </div>
            {requesting && <TeamRequestModal onClose={() => setRequesting(false)} />}
        </section>
    )
}
