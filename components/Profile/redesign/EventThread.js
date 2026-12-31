import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { clamp, createLoop, prefersStill } from './motion'

/**
 * A row that slides sideways along a sagging thread. Each card's height and lean come from where it
 * is on the curve, and its swing from how fast the row is moving. Children must be <li> elements.
 */
export function EventThread({ count, label, children }) {
    const railRef = useRef(null)
    const cordRef = useRef(null)
    const beadsRef = useRef(null)
    const [scrolls, setScrolls] = useState(false)

    useEffect(() => {
        const rail = railRef.current
        const still = prefersStill()
        let width = 0
        let sag = 54
        let cards = []
        let overflow = false
        let slip = 0 // Distance from rest: the slide-in, and the give when a short row is pulled
        let slipSpeed = 0
        let swing = 0
        let swingSpeed = 0
        let fling = 0
        let held = null
        let arrived = still
        let visible = false
        let breeze = 0
        let previous = 0

        const place = () => {
            if (!beadsRef.current) return // The page is being left
            const position = rail.scrollLeft - slip
            cards.forEach(({ node, centre }, index) => {
                const t = (centre - position) / width
                // Past the edges the curve would climb out of the row, so it levels off
                const bob = still ? 0 : Math.cos(breeze * 0.9 + index * 1.3) * 2.4
                const drop = Math.max(-46, 4 * sag * t * (1 - t)) + bob
                const lean = (Math.atan((4 * sag * (1 - 2 * t)) / width) * 180) / Math.PI
                node.style.transform = `translate(${slip.toFixed(1)}px, ${drop.toFixed(1)}px)`
                const give = [1, 0.72, 1.2][index % 3]
                const sway = still ? 0 : Math.sin(breeze + index * 1.15) * 1.65
                node.style.setProperty('--swing', `${(lean * 0.7 + swing * give + sway).toFixed(2)}deg`)
            })
            const beadFlow = still ? 0 : breeze * 18
            beadsRef.current.style.strokeDashoffset = (position - beadFlow).toFixed(1)
        }

        const loop = createLoop((seconds) => {
            if (!still && visible) {
                breeze += seconds * 1.45
            }
            if (!held && arrived) {
                slipSpeed += (-34 * slip - 8.5 * slipSpeed) * seconds
                slip += slipSpeed * seconds
            }
            if (Math.abs(fling) > 12) {
                rail.scrollLeft -= fling * seconds
                fling *= Math.exp(-3.2 * seconds)
            } else fling = 0
            const position = rail.scrollLeft - slip
            const target = clamp(((previous - position) / seconds) * 0.01, 11)
            previous = position
            swingSpeed += (70 * (target - swing) - 5 * swingSpeed) * seconds
            swing += swingSpeed * seconds
            const moving =
                visible || held || fling || Math.abs(slipSpeed) > 1 || Math.abs(swing) > 0.04 || Math.abs(swingSpeed) > 0.1
            if (!moving && arrived) slip = 0
            place()
            return Boolean(moving)
        })

        const measure = () => {
            if (!rail.clientWidth || !cordRef.current) return
            width = rail.clientWidth
            sag = width < 641 ? 22 : 54
            cards = [...rail.children].map((node) => ({ node, centre: node.offsetLeft + node.offsetWidth / 2 }))
            const last = rail.lastElementChild
            overflow = Boolean(last) && last.offsetLeft + last.offsetWidth > width
            setScrolls(overflow)
            rail.style.touchAction = overflow ? '' : 'pan-y'
            if (!arrived) slip = width
            const curve = `M0 4Q${width / 2} ${2 * sag + 4} ${width} 4`
            cordRef.current.setAttribute('d', curve)
            beadsRef.current.setAttribute('d', curve)
            previous = rail.scrollLeft - slip
            place()
        }

        const onScroll = () => (still ? place() : loop.wake())
        const onDown = (event) => {
            // Touch scrolls a long row natively; a short one has nothing to scroll, so it stretches instead.
            if (event.button || (overflow && event.pointerType !== 'mouse')) return
            held = { x: event.clientX, start: event.clientX, at: event.timeStamp, moved: false }
            fling = 0
        }
        const onMove = (event) => {
            if (!held) return
            if (!held.moved) {
                if (Math.abs(event.clientX - held.start) < 6) return
                held.moved = true
                rail.setPointerCapture(event.pointerId)
            }
            const step = event.clientX - held.x
            if (overflow) {
                rail.scrollLeft -= step
                fling = still ? 0 : clamp((step * 1000) / Math.max(8, event.timeStamp - held.at), 2600)
            } else if (!still) slip = clamp(slip + step * 0.7, width * 0.35)
            held.x = event.clientX
            held.at = event.timeStamp
            if (!still) loop.wake()
        }
        const onUp = (event) => {
            if (held && event.timeStamp - held.at > 90) fling = 0
            // Keep the click that ends a drag from opening an event
            if (held?.moved) {
                const swallow = (click) => {
                    click.preventDefault()
                    click.stopPropagation()
                }
                rail.addEventListener('click', swallow, { capture: true, once: true })
                setTimeout(() => rail.removeEventListener('click', swallow, { capture: true }), 60)
            }
            held = null
        }
        const onDragStart = (event) => event.preventDefault()

        const sizes = new ResizeObserver(measure)
        sizes.observe(rail)
        const arrival = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting
                if (visible) {
                    arrived = true
                    loop.wake()
                }
            },
            { threshold: 0.05 }
        )
        if (!still) arrival.observe(rail)
        measure()

        rail.addEventListener('scroll', onScroll, { passive: true })
        rail.addEventListener('pointerdown', onDown)
        rail.addEventListener('pointermove', onMove)
        rail.addEventListener('pointerup', onUp)
        rail.addEventListener('pointercancel', onUp)
        rail.addEventListener('dragstart', onDragStart)
        return () => {
            loop.stop()
            sizes.disconnect()
            arrival.disconnect()
            rail.removeEventListener('scroll', onScroll)
            rail.removeEventListener('pointerdown', onDown)
            rail.removeEventListener('pointermove', onMove)
            rail.removeEventListener('pointerup', onUp)
            rail.removeEventListener('pointercancel', onUp)
            rail.removeEventListener('dragstart', onDragStart)
        }
    }, [count])

    const slide = (direction) =>
        railRef.current.scrollBy({ left: direction * 380, behavior: prefersStill() ? 'auto' : 'smooth' })

    return (
        <div className={styles.threadRow}>
            <svg className={styles.cord} aria-hidden="true">
                <path ref={cordRef} />
                <path ref={beadsRef} />
            </svg>
            <ul ref={railRef} className={styles.rail} tabIndex={scrolls ? 0 : undefined} aria-label={label}>
                {children}
            </ul>
            {scrolls && (
                <div className={styles.slideButtons}>
                    <button type="button" className={styles.btn} onClick={() => slide(-1)} aria-label="Previous events">
                        <ArrowLeft size={20} aria-hidden="true" />
                    </button>
                    <button type="button" className={styles.btn} onClick={() => slide(1)} aria-label="More events">
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                </div>
            )}
        </div>
    )
}
