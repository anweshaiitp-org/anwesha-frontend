import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import gsap from 'gsap'
import styles from './FestPassesSection.module.css'

const FOLDS = 11
const W = 600
const H = 800
const TIE_Y = 520

const lerp = (a, b, t) => a + (b - a) * t

/**
 * Outline of one velvet fold. `open` runs from 0 (curtain closed, folds hang straight
 * and cover the half-stage) to 1 (gathered back and tied at the side).
 */
const foldPath = (index, open) => {
    const edge = (k) => {
        const u = k / FOLDS
        const closed = u * (W + 24)
        return {
            top: lerp(closed, u * W * 0.5, open),
            tie: lerp(closed, u * W * 0.15, open),
            hem: lerp(closed, u * W * 0.24, open),
        }
    }
    const a = edge(index)
    const b = edge(index + 1.15) // Overlap the next fold so no gap can show.
    const f = (n) => n.toFixed(1)
    const down = (e) =>
        `C${f(e.top)},${H * 0.3} ${f(lerp(e.tie, e.top, 0.35))},${TIE_Y - 110} ${f(e.tie)},${TIE_Y} C${f(e.tie)},${TIE_Y + 90} ${f(e.hem)},${H * 0.82} ${f(e.hem)},${H}`
    const up = (e) =>
        `C${f(e.hem)},${H * 0.82} ${f(e.tie)},${TIE_Y + 90} ${f(e.tie)},${TIE_Y} C${f(lerp(e.tie, e.top, 0.35))},${TIE_Y - 110} ${f(e.top)},${H * 0.3} ${f(e.top)},0`
    return `M${f(a.top)},0 ${down(a)} L${f(b.hem)},${H} ${up(b)} Z`
}

function Curtain({ side, open }) {
    const gradient = `velvet-${side}`
    return (
        <svg
            className={`${styles.curtain} ${side === 'right' ? styles.curtainRight : styles.curtainLeft}`}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#2a0307" />
                    <stop offset="0.34" stopColor="#a31422" />
                    <stop offset="0.52" stopColor="#c9202f" />
                    <stop offset="0.74" stopColor="#6d0a14" />
                    <stop offset="1" stopColor="#240206" />
                </linearGradient>
            </defs>
            {Array.from({ length: FOLDS }, (_, i) => (
                <path key={i} data-fold={i} d={foldPath(i, open)} fill={`url(#${gradient})`} />
            ))}
        </svg>
    )
}

/**
 * Pair of layered velvet curtains. Every fold is its own path, so the drape gathers like
 * cloth instead of sliding as one flat panel. Parents drive it with `setOpen(0..1)`.
 */
const StageCurtains = forwardRef(function StageCurtains({ initialOpen = 1 }, ref) {
    const rootRef = useRef(null)
    const state = useRef({ open: initialOpen })

    const draw = () => {
        rootRef.current?.querySelectorAll('[data-fold]').forEach((path) => {
            path.setAttribute('d', foldPath(Number(path.dataset.fold), state.current.open))
        })
        rootRef.current?.style.setProperty('--open', state.current.open.toFixed(3))
    }

    useImperativeHandle(ref, () => ({
        set(open) {
            gsap.killTweensOf(state.current)
            state.current.open = open
            draw()
        },
        to(open, vars = {}) {
            return gsap.to(state.current, {
                open,
                duration: 1.6,
                ease: 'power3.inOut',
                overwrite: true,
                ...vars,
                onUpdate: draw,
            })
        },
    }))

    useEffect(() => {
        const tweenState = state.current
        return () => gsap.killTweensOf(tweenState)
    }, [])

    return (
        <div ref={rootRef} className={styles.curtains} style={{ '--open': initialOpen }} aria-hidden="true">
            {/* Figures are fixed so React never rewrites a path GSAP is drawing. */}
            <Curtain side="left" open={initialOpen} />
            <Curtain side="right" open={initialOpen} />
            <span className={`${styles.tieback} ${styles.tiebackLeft}`} />
            <span className={`${styles.tieback} ${styles.tiebackRight}`} />
        </div>
    )
})

export default React.memo(StageCurtains)
