import { useEffect, useId, useRef, useState } from 'react'
import styles from '../../../styles/profile-redesign.module.css'

/** Flowing translucent wave blend between chapters. The front wave melts smoothly into the chapter below. */
export function Waves({ front = '#0b1330', className = '' }) {
    const uid = useId().replace(/:/g, '')
    const tealGrad = `wave-teal-${uid}`
    const amberGrad = `wave-amber-${uid}`
    const coralGrad = `wave-coral-${uid}`
    const blueGrad = `wave-blue-${uid}`
    const frontGrad = `wave-front-${uid}`

    return (
        <svg
            className={`${styles.waves} ${className}`}
            viewBox="0 0 1440 200"
            preserveAspectRatio="none"
            data-waves
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={tealGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#13a096" stopOpacity="0" />
                    <stop offset="32%" stopColor="#13a096" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#13a096" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={amberGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff8a2b" stopOpacity="0" />
                    <stop offset="34%" stopColor="#ff8a2b" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#ff8a2b" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={coralGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ee3f3a" stopOpacity="0" />
                    <stop offset="36%" stopColor="#ee3f3a" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#ee3f3a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={blueGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1e2438" stopOpacity="0" />
                    <stop offset="40%" stopColor="#1e2438" stopOpacity="0.34" />
                    <stop offset="100%" stopColor={front} stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id={frontGrad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={front} stopOpacity="0" />
                    <stop offset="42%" stopColor={front} stopOpacity="0.72" />
                    <stop offset="82%" stopColor={front} stopOpacity="1" />
                    <stop offset="100%" stopColor={front} stopOpacity="1" />
                </linearGradient>
            </defs>
            <path d="M0 92C220 6 400 14 640 70s520 30 800-52v182H0Z" fill={`url(#${tealGrad})`} />
            <path d="M0 112C230 34 420 44 660 94s520 24 780-44v150H0Z" fill={`url(#${amberGrad})`} />
            <path d="M0 120C230 46 430 58 670 104s510 20 770-38v134H0Z" fill={`url(#${coralGrad})`} />
            <path d="M0 146C250 84 450 96 690 130s500 10 750-32v102H0Z" fill={`url(#${blueGrad})`} />
            <path d="M0 172c260-46 470-34 710-10s480-2 730-24v62H0Z" fill={`url(#${frontGrad})`} />
        </svg>
    )
}

/** Reveals [data-reveal] blocks as they scroll in, and lets waves drift only while they are on screen. */
export function useScrollMotion(rootRef) {
    useEffect(() => {
        const root = rootRef.current
        if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
        root.dataset.motion = 'on'
        const observer = new IntersectionObserver(
            (entries) =>
                entries.forEach(({ target, isIntersecting }) => {
                    if (target.hasAttribute('data-reveal')) {
                        if (!isIntersecting) return
                        target.dataset.seen = 'true'
                        observer.unobserve(target)
                    } else {
                        target.dataset.drift = isIntersecting ? 'on' : 'off'
                    }
                }),
            { rootMargin: '0px 0px -8% 0px' }
        )
        root.querySelectorAll('[data-reveal], [data-waves], [data-chapter]').forEach((node) => observer.observe(node))
        return () => {
            observer.disconnect()
            delete root.dataset.motion
        }
    }, [rootRef])
}

/** The origami bird follows the collage's thread from chapter to chapter as the page scrolls. */
export function FlightThread({ children }) {
    const rootRef = useRef(null)
    const pathRef = useRef(null)
    const birdRef = useRef(null)
    const [box, setBox] = useState({ width: 0, height: 0, d: '' })

    useEffect(() => {
        const root = rootRef.current
        const measure = () => {
            const width = root.clientWidth
            const height = root.clientHeight
            if (!width || !height) return // Not laid out yet; the observer reports again once it is.
            const top = root.getBoundingClientRect().top
            const edge = width > 1300 ? 0.045 : 0.02
            const stops = [...root.querySelectorAll('[data-chapter]')].map(
                (chapter) => chapter.getBoundingClientRect().top - top
            )
            stops.push(height)
            let d = `M${width * (1 - edge)} 0`
            let x = width * (1 - edge)
            stops.slice(1).forEach((y, index) => {
                const next = width * (index % 2 ? 1 - edge : edge)
                const start = stops[index]
                // Hug one margin beside the chapter, then cross over its hills.
                d += ` C${x} ${start + (y - start) * 0.4} ${x} ${y - 190} ${x} ${y - 150}`
                if (index < stops.length - 2) d += ` S${next} ${y - 50} ${next} ${y + 10}`
                x = next
            })
            setBox((old) => (old.d === d ? old : { width, height, d }))
        }
        const observer = new ResizeObserver(measure)
        observer.observe(root)
        window.addEventListener('resize', measure)
        return () => {
            observer.disconnect()
            window.removeEventListener('resize', measure)
        }
    }, [])

    useEffect(() => {
        const path = pathRef.current
        const bird = birdRef.current
        if (!path || !box.d) return undefined
        const length = path.getTotalLength()
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let frame = 0
        const place = () => {
            if (!rootRef.current) return // The page is being left
            frame = 0
            const reader = window.innerHeight * 0.5 - rootRef.current.getBoundingClientRect().top
            const seen = still ? 90 : Math.max(90, reader)
            // The path only ever descends, so search for the point at the reader's height.
            let low = 0
            let high = length
            for (let i = 0; i < 14; i += 1) {
                const middle = (low + high) / 2
                if (path.getPointAtLength(middle).y < seen) low = middle
                else high = middle
            }
            const point = path.getPointAtLength(low)
            const ahead = path.getPointAtLength(Math.min(length, low + 30))
            const lean = Math.max(-24, Math.min(24, (point.x - ahead.x) * -0.8))
            const flip = ahead.x > point.x + 2 ? -1 : 1
            bird.style.transform = `translate(${point.x}px, ${
                point.y
            }px) translate(-50%, -50%) scaleX(${flip}) rotate(${lean * flip}deg)`
            bird.style.opacity = 1
        }
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(place)
        }
        place()
        if (!still) window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', onScroll)
        }
    }, [box])

    return (
        <div ref={rootRef} className={styles.journey}>
            {children}
            <div className={styles.thread} aria-hidden="true">
                <svg width={box.width} height={box.height}>
                    <path ref={pathRef} d={box.d} />
                </svg>
                <img ref={birdRef} src="/home27/hero/layer-bird.webp" alt="" />
            </div>
        </div>
    )
}
