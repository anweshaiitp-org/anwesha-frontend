import { memo, useEffect, useRef } from 'react'
import styles from './ClockWall.module.css'

// The room for one clock, and how far around the pointer the clocks look at it
const CELL = 58
const REACH = 270
const WAVE_SPEED = 1500
const TURN = Math.PI * 2
const IST_MINUTES = 330

/** The hands of a clock in India right now, as angles from the right like canvas uses them. */
const handsNow = () => {
    const minutes = (Date.now() / 60000 + IST_MINUTES) % 720
    return [
        (minutes / 720) * TURN - TURN / 4,
        ((minutes % 60) / 60) * TURN - TURN / 4,
    ]
}

/** The same direction as `goal`, but the shortest way from `angle`. */
const nearest = (goal, angle) => goal + TURN * Math.round((angle - goal) / TURN)

/**
 * The background: a wall of small clocks that show the time. Those near the pointer turn their hands to it and light up
 * in `colour`. When `turn` changes, a wave runs down the wall and every clock goes round once.
 * It only draws while something moves, and stands still for people who asked for less motion.
 */
function ClockWall({ colour, turn }) {
    const canvasRef = useRef(null)
    const wallRef = useRef(null)
    const colourRef = useRef(colour)
    const firstRef = useRef(true)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
        let clocks = []
        let width = 0
        let height = 0
        let frame = 0
        let last = 0
        let pointer = null
        let wave = null

        const hand = (x, y, angle, length) => {
            ctx.moveTo(x - Math.cos(angle) * 2, y - Math.sin(angle) * 2)
            ctx.lineTo(
                x + Math.cos(angle) * length,
                y + Math.sin(angle) * length
            )
        }

        const paint = (clock) => {
            const { x, y, heat, spin } = clock
            const size = 17 + heat * 5
            const draw = (style, alpha) => {
                ctx.strokeStyle = style
                ctx.globalAlpha = alpha * 0.55
                ctx.lineWidth = 1
                ctx.beginPath()
                ctx.arc(x, y, size, 0, TURN)
                ctx.stroke()
                ctx.globalAlpha = alpha
                ctx.lineWidth = 2 + heat * 0.6
                ctx.beginPath()
                hand(x, y, clock.hour + spin, size * 0.52)
                hand(x, y, clock.minute + spin * 2, size * 0.8)
                ctx.stroke()
            }
            draw('#ffe9cf', 0.22 * (1 - heat))
            if (heat > 0.01) draw(colourRef.current, heat)
        }

        /** Moves everything on by `step` seconds. False once nothing moves any more. */
        const move = (step) => {
            const [hour, minute] = handsNow()
            let busy = false
            if (wave) {
                wave.radius += WAVE_SPEED * step
                busy = true
            }
            for (const clock of clocks) {
                const dx = pointer ? pointer.x - clock.x : 0
                const dy = pointer ? pointer.y - clock.y : 0
                const away = pointer ? Math.hypot(dx, dy) : Infinity
                const pull = Math.max(0, 1 - away / REACH)
                const look = pull > 0 && Math.atan2(dy, dx)
                // The hands swing a little too far and come back, the long one is slower
                const swing = (name, rest, stiff) => {
                    const goal = nearest(pull > 0 ? look : rest, clock[name])
                    const speed = `${name}Speed`
                    clock[speed] += (goal - clock[name]) * stiff * step
                    clock[speed] *= Math.exp(-7 * step)
                    clock[name] += clock[speed] * step
                    if (
                        Math.abs(goal - clock[name]) > 0.004 ||
                        Math.abs(clock[speed]) > 0.02
                    )
                        busy = true
                }
                swing('hour', hour, 120)
                swing('minute', minute, 70)

                if (
                    wave &&
                    !clock.passed &&
                    Math.hypot(clock.x - wave.x, clock.y - wave.y) < wave.radius
                ) {
                    clock.passed = true
                    clock.spin = -TURN
                    clock.heat = Math.max(clock.heat, 0.75)
                }
                clock.spin *= Math.exp(-3.4 * step)
                const goal = Math.min(1, pull * 1.5)
                clock.heat +=
                    (goal - clock.heat) *
                    (1 - Math.exp(-(goal > clock.heat ? 12 : 2.6) * step))
                if (
                    Math.abs(clock.spin) > 0.004 ||
                    Math.abs(goal - clock.heat) > 0.004
                )
                    busy = true
            }
            if (wave && wave.radius > width + height) wave = null
            return busy
        }

        const draw = () => {
            ctx.clearRect(0, 0, width, height)
            ctx.lineCap = 'round'
            clocks.forEach(paint)
        }
        const tick = (now) => {
            const step = Math.min(0.033, (now - last) / 1000)
            last = now
            const busy = move(step)
            draw()
            frame = busy ? requestAnimationFrame(tick) : 0
        }
        const wake = () => {
            if (frame || calm.matches || document.hidden) return
            last = performance.now()
            frame = requestAnimationFrame(tick)
        }

        const setUp = () => {
            // The address bar of a phone changes the height all the time, that needs no new wall
            const sameWidth = canvas.clientWidth === width
            if (sameWidth && canvas.clientHeight <= height) return
            const ratio = Math.min(window.devicePixelRatio || 1, 2)
            width = canvas.clientWidth
            height = canvas.clientHeight
            canvas.width = width * ratio
            canvas.height = height * ratio
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
            const [hour, minute] = handsNow()
            const columns = Math.ceil(width / CELL)
            const rows = Math.ceil(height / CELL)
            const gap = width / columns
            clocks = Array.from({ length: columns * rows }, (_, i) => ({
                x: ((i % columns) + 0.5) * gap,
                y: (Math.floor(i / columns) + 0.5) * CELL,
                hour,
                minute,
                hourSpeed: 0,
                minuteSpeed: 0,
                spin: 0,
                heat: 0,
            }))
            draw()
        }

        const onMove = ({ clientX, clientY, pointerType }) => {
            if (calm.matches) return
            pointer = { x: clientX, y: clientY }
            canvas.parentNode.style.setProperty('--x', `${clientX}px`)
            canvas.parentNode.style.setProperty('--y', `${clientY}px`)
            canvas.parentNode.dataset.lit = pointerType
            wake()
        }
        const onLeave = () => {
            pointer = null
            delete canvas.parentNode.dataset.lit
            wake()
        }
        // A finger has no hover: the clocks look at it while it is down
        const onUp = (event) => event.pointerType !== 'mouse' && onLeave()
        const onTime = () => {
            if (!calm.matches) return wake()
            const [hour, minute] = handsNow()
            clocks.forEach((clock) => Object.assign(clock, { hour, minute }))
            return draw()
        }

        wallRef.current = () => {
            if (calm.matches) return draw()
            clocks.forEach((clock) => {
                clock.passed = false
            })
            // From the rings of the calendar
            wave = { x: width / 2, y: height * 0.3, radius: 0 }
            return wake()
        }

        setUp()
        const timer = setInterval(onTime, 20000)
        const root = document.documentElement
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('pointerdown', onMove, { passive: true })
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        window.addEventListener('resize', setUp)
        document.addEventListener('visibilitychange', wake)
        root.addEventListener('pointerleave', onLeave)
        return () => {
            cancelAnimationFrame(frame)
            clearInterval(timer)
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerdown', onMove)
            window.removeEventListener('pointerup', onUp)
            window.removeEventListener('pointercancel', onUp)
            window.removeEventListener('resize', setUp)
            document.removeEventListener('visibilitychange', wake)
            root.removeEventListener('pointerleave', onLeave)
        }
    }, [])

    useEffect(() => {
        colourRef.current = colour
        // Not for the first page, only when it is turned
        if (!firstRef.current) wallRef.current?.()
        firstRef.current = false
    }, [colour, turn])

    return (
        <div
            className={styles.wall}
            style={{ '--day': colour }}
            aria-hidden="true"
        >
            <canvas ref={canvasRef} />
        </div>
    )
}

export default memo(ClockWall)
