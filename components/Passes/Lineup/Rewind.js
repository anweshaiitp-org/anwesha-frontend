import { useRef } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { Doodle } from './LineupArt'
import styles from './Lineup.module.css'

/** Height of the groove, 0 to 100, at a share of the width. */
const groove = (share) => 50 + Math.sin(share * Math.PI * 4) * 24

const LINE = `M${Array.from({ length: 81 }, (_, i) => `${1000 - i * 12.5} ${groove(1 - i / 80).toFixed(1)}`).join('L')}`

/** The pause between the two lineup sections: a record rolls back along its groove as the page is scrolled. */
export default function Rewind() {
    const ref = useRef(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end 0.3'] })
    const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 24, mass: 0.5 })
    const x = useTransform(progress, [0, 1], [94, 6])
    const y = useTransform(x, (value) => groove(value / 100))
    const turn = useTransform(progress, [0, 1], ['0deg', '-900deg'])
    const drawn = useTransform(progress, [0, 1], [0.06, 0.94])

    return (
        <motion.div ref={ref} className={styles.rewind} style={{ '--x': x, '--y': y, '--turn': turn }}>
            <p>
                <svg viewBox="0 0 44 28" aria-hidden="true">
                    <path d="M21 2v24L3 14ZM41 2v24L23 14Z" fill="currentColor" />
                </svg>
                Now, rewind
            </p>
            <div className={styles.groove} aria-hidden="true">
                <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
                    <path d={LINE} />
                    <motion.path d={LINE} style={{ pathLength: drawn }} />
                </svg>
                <span>
                    <Doodle kind="vinyl" />
                </span>
            </div>
        </motion.div>
    )
}
