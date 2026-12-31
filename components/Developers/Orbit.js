import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react'
import {
    ArrowLeft,
    ArrowRight,
    Instagram,
    Linkedin,
    Pause,
    Play,
} from 'lucide-react'
import Portrait from './Portrait'
import styles from './Developers.module.css'

const TITLE = 'Developers'
const AUTO_MS = 3000
const INTRO_MS = 2600

const mod = (n, m) => ((n % m) + m) % m
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** One giant word. Its letters roll up into place when it is shown and out when it isn't. */
function Word({ text, shown }) {
    return (
        <span
            className={styles.word}
            data-shown={shown || undefined}
            style={{ '--len': text.length }}
        >
            {[...text].map((letter, i) => (
                <span key={i} style={{ '--i': i }}>
                    {letter}
                </span>
            ))}
        </span>
    )
}

/**
 * Everyone circles the stage, passing behind and in front of the giant word. Whoever is at the
 * front floods the stage with their colour and turns the word into their name.
 */
const Orbit = forwardRef(function Orbit({ people }, ref) {
    const stageRef = useRef(null)
    const raysRef = useRef(null)
    const cardsRef = useRef([])
    const count = people.length
    // `at` is how far the ring has turned, counted in people
    const ring = useRef({
        at: 0,
        speed: 0,
        target: 0,
        drag: null,
        moved: false,
    })
    const [front, setFront] = useState(0)
    const [intro, setIntro] = useState(true)
    const [playing, setPlaying] = useState(true)
    const playingRef = useRef(true)
    playingRef.current = playing

    const step = useCallback((by) => {
        setIntro(false)
        setPlaying(false)
        ring.current.target = Math.round(ring.current.target) + by
    }, [])

    const bringToFront = useCallback(
        (index) => {
            const { target } = ring.current
            // The short way round
            let by = mod(index - Math.round(target), count)
            if (by > count / 2) by -= count
            step(by)
        },
        [count, step]
    )

    useImperativeHandle(ref, () => ({ bringToFront }), [bringToFront])

    useEffect(() => {
        const stage = stageRef.current
        const state = ring.current
        const still = calm()
        if (still) setPlaying(false)
        let size = null
        let raf = 0
        let last = 0
        let lastTurn = performance.now() + INTRO_MS - AUTO_MS
        let shownFront = -1
        let hovered = false
        let visible = true
        // The ring bursts open from the middle
        let open = still ? 1 : 0
        if (!still) state.at = state.target - 5

        const measure = () => {
            const W = stage.clientWidth
            const H = stage.clientHeight
            const tall = W < H
            const w = Math.min(W * (tall ? 0.62 : 0.4), H * 0.38, 400)
            size = {
                w,
                reach: Math.max(w * 1.2, Math.min(W * 0.42, 900)),
                raise: H * (tall ? 0.5 : 0.2),
                far: tall ? 0.46 : 0.36,
            }
            state.perPixel = 1 / (w * 0.8)
            stage.style.setProperty('--u', `${w}px`)
        }

        const draw = () => {
            if (!raysRef.current) return // The page is being left
            const lean = Math.max(-14, Math.min(14, state.speed * -3))
            cardsRef.current.slice(0, count).forEach((card, i) => {
                if (!card) return
                const angle = ((i - state.at) / count) * Math.PI * 2
                const near = (1 + Math.cos(angle)) / 2
                const scale =
                    (size.far + (1 - size.far) * near ** 1.5) *
                    (0.3 + 0.7 * open)
                const x = Math.sin(angle) * size.reach * open
                const y = -(1 - near) * size.raise
                card.style.transform = `translate(-50%, 0) translate3d(${x.toFixed(
                    1
                )}px, ${y.toFixed(1)}px, 0) rotate(${(
                    lean +
                    Math.sin(angle) * 7
                ).toFixed(2)}deg) scale(${scale.toFixed(4)})`
                card.style.zIndex = Math.round(near * 100)
                card.style.opacity = Math.min(1, open * 2)
            })
            raysRef.current.style.transform = `translate(-50%, -50%) rotate(${(
                state.at * -20
            ).toFixed(2)}deg)`
            const now = mod(Math.round(state.at), count)
            if (now !== shownFront) {
                shownFront = now
                setFront(now)
            }
        }

        const tick = (time) => {
            raf = requestAnimationFrame(tick)
            const dt = Math.min(0.032, (time - last) / 1000 || 0.016)
            last = time
            if (still) {
                state.at = state.target
            } else {
                open += (1 - open) * Math.min(1, dt * 4)
                if (!state.drag) {
                    // A springy settle: it swings a little past, then back
                    state.speed +=
                        ((state.target - state.at) * 60 - state.speed * 9) * dt
                    state.at += state.speed * dt
                }
            }
            if (hovered || state.drag || !playingRef.current) lastTurn = time
            else if (time - lastTurn > AUTO_MS) {
                lastTurn = time
                setIntro(false)
                state.target = Math.round(state.target) + 1
            }
            draw()
        }

        const run = () => {
            cancelAnimationFrame(raf)
            last = 0
            if (visible && !document.hidden) raf = requestAnimationFrame(tick)
        }

        const down = (e) => {
            if (e.button !== 0) return
            state.moved = false
            if (e.target.closest('a, button')) return
            state.drag = { id: e.pointerId, x: e.clientX, time: e.timeStamp }
            state.speed = 0
        }
        const move = (e) => {
            if (state.drag?.id !== e.pointerId) return
            const dx = e.clientX - state.drag.x
            if (!state.moved) {
                if (Math.abs(dx) < 6) return
                state.moved = true
                stage.setPointerCapture(e.pointerId)
                setIntro(false)
                setPlaying(false)
            }
            const seconds = Math.max(1, e.timeStamp - state.drag.time) / 1000
            const by = -dx * state.perPixel
            state.at += by
            state.speed = state.speed * 0.6 + (by / seconds) * 0.4
            state.drag.x = e.clientX
            state.drag.time = e.timeStamp
        }
        const up = (e) => {
            if (state.drag?.id !== e.pointerId) return
            // Holding still before letting go is not a fling
            if (e.timeStamp - state.drag.time > 90) state.speed = 0
            state.drag = null
            if (state.moved) {
                state.speed = Math.max(-26, Math.min(26, state.speed))
                state.target = Math.round(state.at + state.speed * 0.32)
            }
        }
        const enter = (e) => {
            if (e.pointerType === 'mouse')
                hovered = Boolean(e.target.closest('[data-front]'))
        }
        const leave = () => {
            hovered = false
        }

        measure()
        draw()
        const resize = new ResizeObserver(() => {
            measure()
            draw()
        })
        resize.observe(stage)
        const seen = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            run()
        })
        seen.observe(stage)
        stage.addEventListener('pointerdown', down)
        stage.addEventListener('pointermove', move)
        stage.addEventListener('pointerover', enter)
        stage.addEventListener('pointerleave', leave)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
        document.addEventListener('visibilitychange', run)
        return () => {
            cancelAnimationFrame(raf)
            resize.disconnect()
            seen.disconnect()
            stage.removeEventListener('pointerdown', down)
            stage.removeEventListener('pointermove', move)
            stage.removeEventListener('pointerover', enter)
            stage.removeEventListener('pointerleave', leave)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', up)
            document.removeEventListener('visibilitychange', run)
        }
    }, [count])

    return (
        <section
            ref={stageRef}
            className={styles.stage}
            aria-labelledby="developers-title"
        >
            <div className={styles.floods} aria-hidden="true">
                {people.map((person, i) => (
                    <span
                        key={person.name}
                        data-on={front === i || undefined}
                        style={{ background: person.flood }}
                    />
                ))}
            </div>
            <div ref={raysRef} className={styles.rays} aria-hidden="true" />

            <h1
                id="developers-title"
                className={styles.title}
                aria-label={TITLE}
            >
                <span aria-hidden="true" className={styles.words}>
                    <Word text={TITLE} shown={intro} />
                    {people.map((person, i) => (
                        <Word
                            key={person.name}
                            text={person.firstName}
                            shown={!intro && front === i}
                        />
                    ))}
                </span>
            </h1>

            <ul className={styles.ring}>
                {people.map((person, i) => (
                    <li
                        key={person.name}
                        ref={(el) => {
                            cardsRef.current[i] = el
                        }}
                        className={styles.card}
                        data-front={front === i || undefined}
                        style={{ '--colour': person.colour }}
                        onClick={() =>
                            front !== i &&
                            !ring.current.moved &&
                            bringToFront(i)
                        }
                    >
                        <div className={styles.pill}>
                            <div className={styles.figure}>
                                <Portrait
                                    photo={person.photo}
                                    faceSize={0.47}
                                    faceY={0.52}
                                    alt={
                                        person.photo.src.endsWith('unknown.svg')
                                            ? ''
                                            : `Portrait of ${person.name}`
                                    }
                                />
                            </div>
                        </div>
                        <div className={styles.plate}>
                            <h2>{person.name}</h2>
                            {(person.handle || person.linkedin) && (
                                <div className={styles.links}>
                                    {person.handle && (
                                        <a
                                            href={person.instagram}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`${person.name} on Instagram, @${person.handle}`}
                                        >
                                            <Instagram
                                                size={17}
                                                aria-hidden="true"
                                            />
                                            <span>@{person.handle}</span>
                                        </a>
                                    )}
                                    {person.linkedin && (
                                        <a
                                            href={person.linkedin}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`${person.name} on LinkedIn`}
                                        >
                                            <Linkedin
                                                size={17}
                                                aria-hidden="true"
                                            />
                                            {!person.handle && (
                                                <span>LinkedIn</span>
                                            )}
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                    </li>
                ))}
            </ul>

            <div className={styles.controls}>
                <div>
                    <button
                        type="button"
                        onClick={() => step(-1)}
                        aria-label="Previous developer"
                    >
                        <ArrowLeft size={20} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setPlaying((on) => !on)}
                        aria-label={playing ? 'Stop turning' : 'Keep turning'}
                    >
                        {playing ? (
                            <Pause size={20} aria-hidden="true" />
                        ) : (
                            <Play size={20} aria-hidden="true" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => step(1)}
                        aria-label="Next developer"
                    >
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                </div>
                <p>The Web &amp; App team behind Anwesha 2027</p>
            </div>
        </section>
    )
})

export default Orbit
