import { useEffect, useRef } from 'react'
import Portrait from './Portrait'
import { createPit } from './pitPhysics'
import styles from './Developers.module.css'

/** Everyone's head as a ball. They rain in, and can be grabbed, thrown and piled up. */
export default function Pit({ people, onPick }) {
    const boxRef = useRef(null)
    const ballsRef = useRef([])
    const tossRef = useRef(null)
    const count = people.length

    useEffect(() => {
        const box = boxRef.current
        const still = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        const pit = createPit(count)
        const buttons = ballsRef.current.slice(0, count)
        let raf = 0
        let last = 0
        let visible = false
        let loaded = false

        const draw = () =>
            pit.balls.forEach((b, i) => {
                buttons[i].style.transform = `translate3d(${(
                    b.x - pit.r
                ).toFixed(1)}px, ${(b.y - pit.r).toFixed(
                    1
                )}px, 0) rotate(${b.angle.toFixed(3)}rad)`
            })

        const tick = (time) => {
            const dt = last ? Math.min(0.034, (time - last) / 1000) : 0.016
            last = time
            pit.advance(dt)
            draw()
            raf = visible && !pit.resting() ? requestAnimationFrame(tick) : 0
        }
        const wake = () => {
            pit.wake()
            if (raf || !visible || !loaded) return
            last = 0
            raf = requestAnimationFrame(tick)
        }

        const measure = () => {
            pit.resize(box.clientWidth, box.clientHeight)
            box.style.setProperty('--u', `${pit.r * 2}px`)
            if (still) {
                pit.load()
                pit.advance(8)
                pit.balls.forEach((b) => {
                    b.angle = 0
                })
            } else if (!loaded) pit.load()
            draw()
            wake()
        }

        const resize = new ResizeObserver(measure)
        resize.observe(box)
        const seen = new IntersectionObserver(
            ([entry]) => {
                visible = !still && entry.isIntersecting
                if (visible && entry.intersectionRatio > 0.3) loaded = true
                wake()
            },
            { threshold: [0, 0.31] }
        )
        seen.observe(box)

        tossRef.current = () => {
            pit.toss()
            wake()
        }

        const offs = buttons.map((button, i) => {
            const ball = pit.balls[i]
            let start = null
            const pointAt = (e) => {
                const rect = box.getBoundingClientRect()
                return { x: e.clientX - rect.left, y: e.clientY - rect.top }
            }
            const down = (e) => {
                button.dataset.dragged = ''
                if (still || e.button !== 0) return
                start = pointAt(e)
                button.setPointerCapture(e.pointerId)
            }
            const move = (e) => {
                if (!start) return
                const point = pointAt(e)
                if (!ball.held) {
                    if (Math.hypot(point.x - start.x, point.y - start.y) < 6)
                        return
                    button.dataset.dragged = 'yes'
                }
                ball.held = point
                wake()
            }
            const up = () => {
                start = null
                ball.held = null
                wake()
            }
            const events = {
                pointerdown: down,
                pointermove: move,
                pointerup: up,
                pointercancel: up,
            }
            Object.entries(events).forEach(([type, fn]) =>
                button.addEventListener(type, fn)
            )
            return () =>
                Object.entries(events).forEach(([type, fn]) =>
                    button.removeEventListener(type, fn)
                )
        })

        return () => {
            cancelAnimationFrame(raf)
            resize.disconnect()
            seen.disconnect()
            offs.forEach((off) => off())
        }
    }, [count])

    return (
        <section className={styles.pit} aria-labelledby="pit-title">
            <header className={styles.pitHead}>
                <h2 id="pit-title">Throw the developers</h2>
                <p>
                    Grab a head and fling it. Tap one to meet the person it
                    belongs to.
                </p>
                <button type="button" onClick={() => tossRef.current?.()}>
                    Toss everyone
                </button>
            </header>
            <div ref={boxRef} className={styles.box}>
                {people.map((person, i) => (
                    <button
                        key={person.name}
                        ref={(el) => {
                            ballsRef.current[i] = el
                        }}
                        type="button"
                        className={styles.ball}
                        style={{ '--colour': person.colour }}
                        onClick={(e) => {
                            // Letting go after a throw is not a tap; a key press never drags
                            if (e.detail && e.currentTarget.dataset.dragged)
                                return
                            onPick(i)
                        }}
                        aria-label={`Meet ${person.name}`}
                    >
                        <span className={styles.disc}>
                            <Portrait
                                photo={person.photo}
                                faceSize={0.56}
                                faceY={0.47}
                            />
                        </span>
                        <span className={styles.tag}>{person.firstName}</span>
                    </button>
                ))}
            </div>
        </section>
    )
}
