import { useEffect, useRef } from 'react'
import styles from './ScrollThread.module.css'

/**
 * The thread from the hero artwork, carried down the page: it runs along the bottom edge of
 * the navbar and shows how far through the night you are, with a spark at its head.
 */
export default function ScrollThread() {
    const lineRef = useRef(null)
    const sparkRef = useRef(null)

    useEffect(() => {
        const line = lineRef.current
        const spark = sparkRef.current
        let drawn = -1
        const tick = () => {
            const range = document.documentElement.scrollHeight - window.innerHeight
            const at = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
            if (Math.abs(at - drawn) < 0.0002) return
            drawn = at
            line.style.transform = `scaleX(${at.toFixed(4)})`
            spark.style.transform = `translateX(${(at * 100).toFixed(2)}vw)`
            spark.style.opacity = at > 0.004 ? 1 : 0
        }
        // Read layout only after something moved, never on idle frames.
        let queued = false
        const queue = () => {
            if (queued) return
            queued = true
            requestAnimationFrame(() => {
                queued = false
                tick()
            })
        }
        window.addEventListener('scroll', queue, { passive: true })
        window.addEventListener('resize', queue)
        queue()
        return () => {
            window.removeEventListener('scroll', queue)
            window.removeEventListener('resize', queue)
        }
    }, [])

    return (
        <div className={styles.thread} aria-hidden="true">
            <span ref={lineRef} className={styles.line} />
            <span ref={sparkRef} className={styles.spark} />
        </div>
    )
}
