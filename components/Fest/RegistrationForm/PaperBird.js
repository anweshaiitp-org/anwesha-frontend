import { memo, useEffect, useRef } from 'react'
import { BIRD_POSE, ease, paperShapes } from './paperShapes'
import styles from './RegistrationForm.module.css'

const FLIGHT_SECONDS = 2.6
const LANDED_WIDTH = 200
const START = paperShapes(0)

/**
 * Folds from a sheet into a bird as `pose` goes from 0 to 4.
 * With `landing` it flies onto the element in `perchRef`. `lookRef` holds where the pointer is, so the paper turns to it.
 */
function PaperBird({ pose, landing, perchRef, lookRef }) {
    const homeRef = useRef(null)
    const birdRef = useRef(null)
    const goalRef = useRef({ pose, landing })
    const redrawRef = useRef(null)

    useEffect(() => {
        goalRef.current = { pose, landing }
        redrawRef.current?.()
    }, [pose, landing])

    useEffect(() => {
        const home = homeRef.current
        const bird = birdRef.current
        const pieces = bird.querySelectorAll('polygon')
        const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
        let at = goalRef.current.pose
        let flown = 0
        let turn = [0, 0]
        let last = 0
        let frame = 0
        let onScreen = true
        let drawn = false
        const colours = []

        const draw = (gap, time) => {
            const still = quiet.matches
            const goal = goalRef.current
            const target = goal.landing ? BIRD_POSE : goal.pose
            const before = at
            at = still || Math.abs(target - at) < 0.001 ? target : at + (target - at) * (1 - Math.exp(-gap * 2.6))
            // Only the open bird moves its wings. A sheet at rest keeps its shape, so there is nothing to redraw.
            if (at !== before || at > 3 || !drawn) {
                drawn = true
                paperShapes(at, still ? 0 : time).forEach(({ points, colour }, i) => {
                    pieces[i].setAttribute('points', points)
                    if (colours[i] === colour) return
                    colours[i] = colour
                    pieces[i].setAttribute('fill', colour)
                    pieces[i].setAttribute('stroke', colour)
                })
            }

            let [x, y, size, lean] = [0, still ? 0 : Math.sin(time * 1.3) * 7, 1, 0]
            const perch = goal.landing && perchRef.current
            flown = perch ? (still ? 1 : Math.min(1, flown + gap / FLIGHT_SECONDS)) : 0
            if (perch) {
                const from = home.getBoundingClientRect()
                const to = perch.getBoundingClientRect()
                const t = ease(flown)
                const arc = Math.sin(t * Math.PI)
                x += (to.left + to.width / 2 - from.left - from.width / 2) * t - arc * 90
                y += (to.top + to.height / 2 - from.top - from.height / 2) * t - arc * 170
                size = 1 - t * (1 - LANDED_WIDTH / bird.clientWidth)
                lean = arc * -16
            }
            turn = turn.map((angle, i) => (still ? 0 : angle + (lookRef.current[i] - angle) * 0.06))
            bird.style.transform =
                `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${size.toFixed(3)}) rotate(${lean.toFixed(1)}deg) ` +
                `rotateY(${(turn[0] * 26).toFixed(1)}deg) rotateX(${(turn[1] * -18).toFixed(1)}deg)`
        }

        const tick = (now) => {
            const gap = Math.min(0.25, (now - (last || now)) / 1000)
            last = now
            if (onScreen || goalRef.current.landing) draw(gap, now / 1000)
            frame = requestAnimationFrame(tick)
        }
        const start = () => {
            cancelAnimationFrame(frame)
            last = 0
            draw(0, 0)
            if (!quiet.matches) frame = requestAnimationFrame(tick)
        }
        // Without movement nothing draws by itself, so each change draws once
        const redraw = () => {
            if (quiet.matches) draw(0, 0)
        }
        const watcher = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting
        })

        redrawRef.current = redraw
        watcher.observe(home)
        quiet.addEventListener('change', start)
        window.addEventListener('resize', redraw)
        start()
        return () => {
            cancelAnimationFrame(frame)
            watcher.disconnect()
            quiet.removeEventListener('change', start)
            window.removeEventListener('resize', redraw)
        }
    }, [perchRef, lookRef])

    return (
        <div className={styles.art} ref={homeRef}>
            <svg className={styles.bird} ref={birdRef} viewBox="-130 -130 260 260" role="img" aria-label="A sheet of paper that folds into a bird as you finish each part">
                {START.map(({ points, colour }, i) => (
                    <polygon key={i} points={points} fill={colour} stroke={colour} strokeWidth="1" strokeLinejoin="round" />
                ))}
            </svg>
        </div>
    )
}

export default memo(PaperBird)
