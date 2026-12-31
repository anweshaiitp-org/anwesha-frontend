import { useEffect, useRef, useState } from 'react'
import styles from '../../styles/aboutUs.module.css'
import { prefersStill } from '../Profile/redesign/motion'
import { CollageWindow } from './CollageArt'

const PHOTOS = [
    [0, 0, 1, 1],
    [0.28, 0.36, 0.3, 0.3],
    [0.07, 0.04, 0.36, 0.36],
    [0.7, 0.54, 0.3, 0.3],
]

/** A camera and its prints. Every few seconds, or when pressed, it flashes and the top print goes to the back. */
export default function PhotoDeck() {
    const deck = useRef(null)
    const [turns, setTurns] = useState(0)

    useEffect(() => {
        if (prefersStill()) return
        const timer = setInterval(() => {
            const held = deck.current.matches(':hover, :focus-visible')
            if (!held && !document.hidden && deck.current.getBoundingClientRect().bottom > 70) setTurns((n) => n + 1)
        }, 3600)
        return () => clearInterval(timer)
    }, [])

    return (
        <button
            ref={deck}
            type="button"
            className={styles.deck}
            onClick={() => setTurns((n) => n + 1)}
            aria-label="Show the next photo"
        >
            {PHOTOS.map((crop, index) => {
                const depth = (((index - turns) % PHOTOS.length) + PHOTOS.length) % PHOTOS.length
                const leaving = turns > 0 && depth === PHOTOS.length - 1
                return (
                    <span
                        key={crop.join()}
                        className={`${styles.picture} ${leaving ? styles.leaving : ''}`}
                        style={{ '--depth': depth }}
                    >
                        <CollageWindow crop={crop} tint="hero" />
                    </span>
                )
            })}
            {turns > 0 && <span key={turns} className={styles.burst} />}
            <img key={`camera-${turns}`} src="/home27/hero/camera-cutout.webp" alt="" className={styles.camera} />
        </button>
    )
}
