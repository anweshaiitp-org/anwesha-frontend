import { memo, useEffect, useRef } from 'react'
import styles from '../../../styles/profile-redesign.module.css'
import { Waves } from './FlightThread'
import { createLoop, prefersStill } from './motion'

const BIRD = '/home27/hero/layer-bird.webp'

// What travels across each join. `place` gets the scroll progress (0 entering, 1 leaving), the size
// of the join, and `ride(share)`, which gives the point and tilt of the wave crest at that share.
const SCENES = {
    boat: {
        items: [
            <svg key="boat" viewBox="0 0 120 84" width="104">
                <polygon points="60,4 60,52 26,52" fill="#fff3e2" />
                <polygon points="60,4 94,52 60,52" fill="#ffc9a0" />
                <polygon points="4,46 116,46 92,80 28,80" fill="#ee3f3a" />
                <polygon points="4,46 60,46 28,80" fill="#ff7a45" />
            </svg>,
        ],
        place: (progress, size, ride) => {
            const { x, y, tilt } = ride(0.22 + progress * 0.7)
            return [{ x, y: y - 28, turn: tilt }]
        },
    },
    record: {
        items: [
            <svg key="record" viewBox="0 0 120 120" width="116">
                <circle cx="60" cy="60" r="58" fill="#0b1330" stroke="#fff3e2" strokeWidth="3" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#3c5a7d" strokeWidth="2" strokeDasharray="100 34" />
                <circle cx="60" cy="60" r="36" fill="none" stroke="#3c5a7d" strokeWidth="2" strokeDasharray="70 26" />
                <circle cx="60" cy="60" r="24" fill="#ff8a2b" />
                <path d="M60 36a24 24 0 0 1 24 24H60Z" fill="#ee3f3a" />
                <circle cx="60" cy="60" r="5" fill="#fff3e2" />
            </svg>,
        ],
        place: (progress, size, ride) => {
            const { x, y } = ride(0.06 + progress * 0.84)
            // Turns exactly as far as it has rolled
            return [{ x, y: y - 50, turn: ((x / 58) * 180) / Math.PI }]
        },
    },
    dusk: {
        items: [
            <svg key="sun" viewBox="0 0 120 120" width="150">
                <circle cx="60" cy="60" r="58" fill="#ff8a2b" />
            </svg>,
            <svg key="moon" viewBox="0 0 120 120" width="112">
                <circle cx="60" cy="60" r="58" fill="#fff3e2" />
                <circle cx="40" cy="42" r="10" fill="#e3d3bb" />
                <circle cx="78" cy="70" r="15" fill="#e3d3bb" />
                <circle cx="70" cy="28" r="6" fill="#e3d3bb" />
            </svg>,
        ],
        place: (progress, size) => [
            { x: size.width * (0.36 - progress * 0.1), y: size.height * (-0.25 + progress * 1.6) },
            { x: size.width * (0.58 + progress * 0.1), y: size.height * (1.3 - progress * 1.5) },
        ],
    },
    flock: {
        items: [120, 84, 60].map((width) => <img key={width} src={BIRD} alt="" width={width} />),
        place: (progress, size, ride) =>
            [0, 0.09, 0.17].map((late, index) => {
                const own = Math.max(0, progress - late)
                const { x, y } = ride(0.42 + index * 0.1 + own * 0.42)
                return {
                    x,
                    y: y - 10 - own * own * size.height * 0.85,
                    turn: -16 + own * 14,
                    flip: true,
                    fade: (0.8 - own) * 6,
                }
            }),
    },
}

/** The join between two sections: the waves part as it scrolls up, and a small scene plays across them. */
export const SectionBridge = memo(function SectionBridge({ scene, front, className = styles.bridgeTop }) {
    const ref = useRef(null)

    useEffect(() => {
        const bridge = ref.current
        const crest = bridge.querySelector('[data-waves] path')
        const items = [...bridge.querySelectorAll('[data-item]')]
        const still = prefersStill()
        const length = crest.getTotalLength()
        // The crest runs left to right for its first part, then closes the shape around the bottom.
        const points = []
        for (let at = 0; at <= length; at += 12) {
            const point = crest.getPointAtLength(at)
            if (points.length && point.x <= points[points.length - 1].x) break
            points.push(point)
        }
        const size = { width: 0, height: 0 }
        let shown = -1

        const ride = (share) => {
            // The waves are drawn 10% wider than the page
            const across = ((share + 0.05) / 1.1) * 1440
            const next = Math.max(
                1,
                points.findIndex((point) => point.x >= across)
            )
            const [a, b] = [points[next - 1], points[next]]
            const y = a.y + ((b.y - a.y) * (across - a.x)) / (b.x - a.x)
            const slope = ((b.y - a.y) / 200) * size.height
            const run = ((b.x - a.x) / 1440) * size.width * 1.1
            return {
                x: share * size.width,
                y: (y / 200) * size.height,
                tilt: (Math.atan2(slope, run) * 180) / Math.PI,
            }
        }
        const draw = (progress) => {
            bridge.style.setProperty('--gap', (1 - progress).toFixed(3))
            SCENES[scene].place(progress, size, ride).forEach(({ x, y, turn = 0, flip, fade = 1 }, index) => {
                items[index].style.opacity = Math.max(0, Math.min(1, fade))
                items[index].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) ${
                    flip ? 'scaleX(-1) ' : ''
                }rotate(${turn.toFixed(1)}deg)`
            })
        }
        const target = () => {
            const box = bridge.getBoundingClientRect()
            size.width = box.width
            size.height = box.height
            return Math.max(0, Math.min(1, 1 - (box.top + box.height / 2) / window.innerHeight))
        }
        if (still) {
            target()
            draw(0.55)
            return undefined
        }
        const loop = createLoop((seconds) => {
            const goal = target()
            if (shown < 0) shown = goal
            shown += (goal - shown) * Math.min(1, seconds * 4.5)
            draw(shown)
            return Math.abs(goal - shown) > 0.0008
        })
        const wake = () => loop.wake()
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                window.addEventListener('scroll', wake, { passive: true })
                wake()
            } else window.removeEventListener('scroll', wake)
        })
        observer.observe(bridge)
        window.addEventListener('resize', wake)
        wake()
        return () => {
            loop.stop()
            observer.disconnect()
            window.removeEventListener('scroll', wake)
            window.removeEventListener('resize', wake)
        }
    }, [scene])

    return (
        <div ref={ref} className={`${styles.bridge} ${className}`} aria-hidden="true">
            {SCENES[scene].items.map((item) => (
                <span key={item.key} data-item className={styles.bridgeItem}>
                    {item}
                </span>
            ))}
            <Waves front={front} />
        </div>
    )
})
