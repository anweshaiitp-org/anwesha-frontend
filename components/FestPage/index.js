import { memo, useEffect, useRef, useState } from 'react'
import useScrollMotion from './useScrollMotion'
import styles from './FestPage.module.css'

/** The whole page. Change `motionKey` when sections appear or go, so the scroll motion is set up again. */
export function FestPage({ motionKey = '', className = '', children }) {
    const rootRef = useRef(null)
    useScrollMotion(rootRef, motionKey)
    return (
        <div className={`${styles.page} ${className}`} ref={rootRef}>
            {children}
        </div>
    )
}

const HILLS = [
    {
        d: 'M0 120C150 30 300 60 430 130S760 190 900 90 1180 40 1280 90V270H0z',
        fill: '#0a9aa6',
        depth: 42,
    },
    {
        d: 'M0 170C120 90 260 90 400 170S700 230 860 150 1150 100 1280 150V270H0z',
        fill: '#ef0f7e',
        depth: 28,
    },
    {
        d: 'M0 170C120 90 260 90 400 170S700 230 860 150 1150 100 1280 150',
        stroke: '#ffa31a',
        strokeWidth: 9,
        depth: 28,
    },
    {
        d: 'M0 190C170 140 280 160 420 210S760 250 930 190 1180 160 1280 190V270H0z',
        fill: '#6a1fb0',
        depth: 13,
    },
    {
        d: 'M0 206C170 156 280 176 420 226S760 266 930 206 1180 176 1280 206',
        stroke: '#a24be0',
        strokeWidth: 3,
        depth: 13,
    },
    {
        d: 'M0 240C200 190 380 215 560 243S960 250 1280 222V270H0z',
        fill: '#1b0c3b',
    },
]

/** Sky, sun and hills. `className` places it, `sunClass` places the sun; the brightness comes from --p. */
export const Sky = memo(function Sky({ className, sunClass }) {
    return (
        <div className={`${styles.sky} ${className}`} aria-hidden="true">
            <div className={sunClass}>
                <div data-depth="150">
                    <div className={styles.sun} />
                </div>
            </div>
            <svg
                className={styles.hills}
                viewBox="0 0 1280 270"
                preserveAspectRatio="none"
            >
                {HILLS.map(({ depth, fill = 'none', ...path }) => (
                    <path
                        key={path.d}
                        {...path}
                        fill={fill}
                        data-depth={depth}
                    />
                ))}
            </svg>
            <div className={styles.shade} />
        </div>
    )
})

/** A paper card with a cut corner. `accent` is the colour of the folded corner. */
export function Card({ accent, className = '', children, ...rest }) {
    return (
        <div
            {...rest}
            className={`${styles.card} ${className}`}
            style={{ '--accent': accent }}
        >
            <div className={styles.paper} />
            <div className={styles.flap} />
            {children}
        </div>
    )
}

export const Tag = ({ tone = '', children }) => (
    <span className={`${styles.tag} ${styles[tone] || ''}`}>{children}</span>
)

/** Draws its children only when they are about to be seen. `height` keeps the room for them until then. */
export function WhenNear({ height, children }) {
    const ref = useRef(null)
    const [near, setNear] = useState(false)

    useEffect(() => {
        if (near) return undefined
        const watcher = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && setNear(true),
            { rootMargin: '400px' }
        )
        watcher.observe(ref.current)
        return () => watcher.disconnect()
    }, [near])

    return (
        <div ref={ref} style={near ? undefined : { minHeight: height }}>
            {near && children}
        </div>
    )
}

export { styles as festStyles }
