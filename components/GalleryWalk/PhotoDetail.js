import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { cropStyle, photos, prefersCalm, ratioOf, urlOf } from './photo'
import styles from './GalleryWalk.module.css'

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

/** Flies the picture between its place on the wall (or in the list) and the dialog. */
function fly(el, from, direction) {
    const to = el.getBoundingClientRect()
    if (!from?.width || !to.width) return null
    const dx = from.left + from.width / 2 - (to.left + to.width / 2)
    const dy = from.top + from.height / 2 - (to.top + to.height / 2)
    return el.animate(
        [
            {
                transform: `translate(${dx}px, ${dy}px) scale(${
                    from.width / to.width
                }, ${from.height / to.height})`,
            },
            { transform: 'none' },
        ],
        {
            duration: direction === 'normal' ? 620 : 420,
            easing: EASE,
            direction,
            fill: 'both',
        }
    )
}

export default function PhotoDetail({ startIndex, rectOf, onClose }) {
    const [index, setIndex] = useState(startIndex)
    const [leaving, setLeaving] = useState(false)
    const dialogRef = useRef(null)
    const pictureRef = useRef(null)
    const closing = useRef(false)
    const photo = photos[index]

    useEffect(() => {
        const opener = document.activeElement
        dialogRef.current.focus()
        const flight = prefersCalm()
            ? null
            : fly(pictureRef.current, rectOf?.(photos[startIndex].id), 'normal')
        return () => {
            flight?.cancel()
            if (opener?.isConnected) opener.focus({ preventScroll: true })
        }
    }, [rectOf, startIndex])

    const close = useCallback(() => {
        if (closing.current) return
        closing.current = true
        const home = prefersCalm() ? null : rectOf?.(photo.id)
        const flight = home && fly(pictureRef.current, home, 'reverse')
        if (!flight) return onClose()
        setLeaving(true)
        flight.onfinish = onClose
    }, [onClose, photo.id, rectOf])

    const step = useCallback(
        (by) => setIndex((i) => (i + by + photos.length) % photos.length),
        []
    )

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') close()
            else if (e.key === 'ArrowLeft') step(-1)
            else if (e.key === 'ArrowRight') step(1)
            else if (e.key === 'Tab') {
                // keep focus inside the dialog
                const stops = [...dialogRef.current.querySelectorAll('button')]
                const first = stops[0]
                const last = stops[stops.length - 1]
                const now = document.activeElement
                if (
                    e.shiftKey &&
                    (now === first || now === dialogRef.current)
                ) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && now === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [close, step])

    return (
        <div
            ref={dialogRef}
            className={`${styles.detail} ${
                leaving ? styles.detailLeaving : ''
            }`}
            role="dialog"
            aria-modal="true"
            aria-label={photo.title}
            tabIndex={-1}
            onClick={(e) => e.target === e.currentTarget && close()}
        >
            <figure className={styles.detailBody}>
                <div
                    ref={pictureRef}
                    className={styles.detailPicture}
                    style={{
                        aspectRatio: ratioOf(photo),
                        '--ratio': ratioOf(photo),
                    }}
                >
                    <img
                        key={photo.id}
                        src={urlOf(photo)}
                        alt={photo.alt}
                        style={cropStyle(photo)}
                    />
                </div>
                <figcaption
                    className={styles.detailText}
                    key={photo.id}
                    aria-live="polite"
                >
                    <p className={styles.kicker}>{photo.collection.title}</p>
                    <h2>{photo.title}</h2>
                    {photo.artist && (
                        <p className={styles.artist}>{photo.artist}</p>
                    )}
                    <p>{photo.description}</p>
                </figcaption>
            </figure>
            <div className={styles.detailNav}>
                <button
                    type="button"
                    className={styles.round}
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                >
                    <ArrowLeft size={18} />
                </button>
                <button
                    type="button"
                    className={styles.round}
                    onClick={() => step(1)}
                    aria-label="Next photo"
                >
                    <ArrowRight size={18} />
                </button>
                <button
                    type="button"
                    className={styles.round}
                    onClick={close}
                    aria-label="Close photo"
                >
                    <X size={18} />
                </button>
            </div>
        </div>
    )
}
