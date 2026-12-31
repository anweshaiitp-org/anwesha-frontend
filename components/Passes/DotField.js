import { useEffect, useRef } from 'react'
import styles from './Passes.module.css'

// How far around the mouse dots are joined, and how close two dots must be for a line
const REACH = 280
const LINK = 66
const BLOOM = 190
const DOT = '#63c9dc'
const SPARKS = ['#ff8a4c', '#ffc24d', '#ff8a4c', '#8be0c8']

/** Small fest shapes around 0,0, about 2 units wide. */
const buildShapes = () => {
    const polygon = (points) => {
        const path = new Path2D()
        points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
        path.closePath()
        return path
    }
    const star = polygon(
        Array.from({ length: 10 }, (_, i) => {
            const radius = i % 2 ? 0.46 : 1.1
            const angle = (Math.PI / 5) * i - Math.PI / 2
            return [Math.cos(angle) * radius, Math.sin(angle) * radius]
        })
    )
    const sparkle = new Path2D('M0-1.2Q.14-.14 1.2 0Q.14 .14 0 1.2Q-.14 .14-1.2 0Q-.14-.14 0-1.2Z')
    const moon = new Path2D('M.35-1A1.05 1.05 0 1 0 .35 1A1.25 1.25 0 0 1 .35-1Z')
    const ticket = new Path2D('M-1.2-.65H1.2V-.25A.25 .25 0 0 0 1.2 .25V.65H-1.2V.25A.25 .25 0 0 0-1.2-.25Z')
    const note = new Path2D('M-.15-1.1L.95-.8V-.3L.12-.52V.62A.5 .4 0 1 1-.15 .28Z')
    const kite = new Path2D('M0-1.15L.75-.2L0 .7L-.75-.2ZM0 .7L.35 1.15H-.35Z')
    const heart = new Path2D('M0 1C-1.5-.1-.95-1.05-.45-.95C-.15-.9 0-.6 0-.45C0-.6 .15-.9 .45-.95C.95-1.05 1.5-.1 0 1Z')
    const triangle = polygon([[0, -1], [0.95, 0.75], [-0.95, 0.75]])
    return [star, ticket, sparkle, note, kite, moon, triangle, heart]
}

/**
 * The desktop background: drifting dots that brighten near the mouse and join up into a changing net,
 * where the coloured ones open into small shapes. Still for reduced motion, absent on phones.
 */
export default function DotField() {
    const canvasRef = useRef(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        const wide = window.matchMedia('(min-width: 1021px)')
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
        const shapes = buildShapes()
        let dots = []
        let width = 0
        let height = 0
        let frame = 0
        let last = 0
        let mouse = null

        const draw = (step) => {
            const top = canvas.getBoundingClientRect().top
            // Until the mouse moves, the net sits between the headline and the tickets
            const x0 = mouse ? mouse.x : width * 0.44
            const y0 = mouse ? mouse.y - top : height * 0.72
            const near = []
            ctx.clearRect(0, 0, width, height)
            dots.forEach((dot) => {
                dot.x += dot.vx * step
                dot.y += dot.vy * step
                if (dot.x < 0 || dot.x > width) {
                    dot.vx *= -1
                    dot.x = Math.min(width, Math.max(0, dot.x))
                }
                if (dot.y < 0 || dot.y > height) {
                    dot.vy *= -1
                    dot.y = Math.min(height, Math.max(0, dot.y))
                }
                const away = Math.hypot(dot.x - x0, dot.y - y0)
                if (away < REACH) near.push(dot)
                ctx.globalAlpha = Math.max(0.16, 1 - away / (width / 1.7))
                ctx.fillStyle = dot.colour
                if (dot.shape) {
                    const goal = mouse ? Math.max(0, 1 - away / BLOOM) : 0
                    dot.open += (goal - dot.open) * Math.min(1, step * 0.09)
                    if (dot.open > 0.03) {
                        const size = dot.r + 9 * Math.sqrt(dot.open)
                        ctx.save()
                        ctx.translate(dot.x, dot.y)
                        ctx.rotate(dot.tilt + (1 - dot.open) * 1.4)
                        ctx.scale(size, size)
                        ctx.fill(dot.shape)
                        ctx.restore()
                        return
                    }
                }
                ctx.beginPath()
                ctx.arc(dot.x, dot.y, dot.r, 0, 6.2832)
                ctx.fill()
            })
            ctx.strokeStyle = DOT
            ctx.lineWidth = 0.7
            near.forEach((a, i) => {
                const strength = Math.max(0, 0.75 * (1 - Math.hypot(a.x - x0, a.y - y0) / REACH))
                for (let j = i + 1; j < near.length; j++) {
                    const b = near[j]
                    if (Math.abs(a.x - b.x) > LINK || Math.abs(a.y - b.y) > LINK) continue
                    ctx.globalAlpha = strength
                    ctx.beginPath()
                    ctx.moveTo(a.x, a.y)
                    ctx.lineTo(b.x, b.y)
                    ctx.stroke()
                }
            })
        }

        const loop = (now) => {
            draw(Math.min((now - last) / 33, 2))
            last = now
            frame = window.requestAnimationFrame(loop)
        }

        const setup = () => {
            window.cancelAnimationFrame(frame)
            dots = []
            if (!wide.matches) return
            const ratio = Math.min(window.devicePixelRatio || 1, 2)
            width = canvas.clientWidth
            height = canvas.clientHeight
            canvas.width = width * ratio
            canvas.height = height * ratio
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
            dots = Array.from({ length: width > 1300 ? 480 : 360 }, (_, i) => {
                const spark = i % 5 === 0
                return {
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.9,
                    vy: (Math.random() - 0.5) * 0.9,
                    r: 0.7 + 1.5 * Math.random(),
                    colour: spark ? SPARKS[(i / 5) % SPARKS.length] : DOT,
                    shape: spark ? shapes[(i / 5) % shapes.length] : null,
                    tilt: Math.random() - 0.5,
                    open: 0,
                }
            })
            if (calm.matches) {
                draw(0)
                return
            }
            last = performance.now()
            frame = window.requestAnimationFrame(loop)
        }
        const onMove = (event) => {
            if (event.pointerType !== 'touch') mouse = { x: event.clientX, y: event.clientY }
        }
        const onResize = () => {
            if (canvas.clientWidth !== width || canvas.clientHeight !== height) setup()
        }

        setup()
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('resize', onResize)
        calm.addEventListener('change', setup)
        return () => {
            window.cancelAnimationFrame(frame)
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('resize', onResize)
            calm.removeEventListener('change', setup)
        }
    }, [])

    return (
        <div className={styles.dots} aria-hidden="true">
            <canvas ref={canvasRef} />
        </div>
    )
}
