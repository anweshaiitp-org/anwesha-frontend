import { memo, useEffect, useRef } from 'react'
import { BIRD_POSE, paperShapes } from '../Fest/RegistrationForm/paperShapes'
import styles from './FestPage.module.css'

const FRAME_MS = 32
const REST = paperShapes(BIRD_POSE)

/**
 * The paper bird of the homepage, moving its wings. `onFrame(bird, { gap, time, still })` can also move it.
 * It rests while it is off the screen, while the tab is hidden, and for people who asked for less motion.
 * Change `redrawKey` when `onFrame` has a new goal, for when nothing moves by itself.
 */
function Bird({ className, onFrame, redrawKey }) {
    const birdRef = useRef(null)
    const frameRef = useRef(onFrame)
    const redrawRef = useRef(null)
    frameRef.current = onFrame

    useEffect(() => {
        const bird = birdRef.current
        const pieces = bird.querySelectorAll('polygon')
        const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
        let last = 0
        let frame = 0
        let onScreen = true

        const draw = (gap, time) => {
            const still = quiet.matches
            paperShapes(BIRD_POSE, still ? 0 : time).forEach(({ points }, i) =>
                pieces[i].setAttribute('points', points)
            )
            frameRef.current?.(bird, { gap, time, still })
        }
        const tick = (now) => {
            frame = requestAnimationFrame(tick)
            if (now - last < FRAME_MS) return
            const gap = Math.min(0.1, (now - (last || now)) / 1000)
            last = now
            draw(gap, now / 1000)
        }
        const start = () => {
            cancelAnimationFrame(frame)
            last = 0
            draw(0, 0)
            if (!quiet.matches && onScreen) frame = requestAnimationFrame(tick)
        }
        const redraw = () => {
            if (quiet.matches) draw(0, 0)
        }
        const watcher = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting === onScreen) return
            onScreen = entry.isIntersecting
            if (onScreen) start()
            else cancelAnimationFrame(frame)
        })

        redrawRef.current = redraw
        // The bird itself moves, so its home decides whether it can be seen
        watcher.observe(bird.parentNode)
        quiet.addEventListener('change', start)
        window.addEventListener('resize', redraw)
        start()
        return () => {
            cancelAnimationFrame(frame)
            watcher.disconnect()
            quiet.removeEventListener('change', start)
            window.removeEventListener('resize', redraw)
        }
    }, [])

    useEffect(() => {
        redrawRef.current?.()
    }, [redrawKey])

    return (
        <svg
            className={`${styles.bird} ${className}`}
            ref={birdRef}
            viewBox="-130 -130 260 260"
            aria-hidden="true"
        >
            {REST.map(({ points, colour }, i) => (
                <polygon
                    key={i}
                    points={points}
                    fill={colour}
                    stroke={colour}
                    strokeWidth="1"
                    strokeLinejoin="round"
                />
            ))}
        </svg>
    )
}

export default memo(Bird)
