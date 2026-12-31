import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { collections, photos, prefersCalm } from './photo'
import { createRotunda } from './rotundaScene'
import styles from './GalleryWalk.module.css'

const TIPS = {
    look: 'Look closer',
    photo: 'Open the photo',
    plaque: 'View the collection',
}

export default function Rotunda({
    paused,
    onOpenPhoto,
    onOpenCollection,
    onFail,
}) {
    const stageRef = useRef(null)
    const tipRef = useRef(null)
    const sceneRef = useRef(null)
    const [place, setPlace] = useState(0)
    const [focused, setFocused] = useState(null) // { photo } or { plaque }
    const [tip, setTip] = useState(null)
    const [shown, setShown] = useState(false)
    const [landed, setLanded] = useState(false)
    const [touch, setTouch] = useState(false)

    const rectOf = useCallback((id) => sceneRef.current?.rectOf(id), [])

    useEffect(() => {
        setTouch(window.matchMedia('(hover: none)').matches)
        try {
            sceneRef.current = createRotunda({
                host: stageRef.current,
                collections,
                calm: prefersCalm(),
                onShown: () => setShown(true),
                onLanded: () => setLanded(true),
                onPlace: setPlace,
                onFocus: setFocused,
                onTip: setTip,
                onOpenPhoto: (photo) => onOpenPhoto(photo.id, rectOf),
                onOpenCollection: (collection) =>
                    onOpenCollection(collection.slug),
                onLost: onFail,
            })
        } catch (err) {
            console.warn('3D gallery unavailable:', err)
            onFail()
        }
        return () => {
            sceneRef.current?.dispose()
            sceneRef.current = null
        }
    }, [onFail, onOpenCollection, onOpenPhoto, rectOf])

    useEffect(() => {
        sceneRef.current?.setPaused(paused)
    }, [paused])

    const moveTip = (e) => {
        if (tipRef.current)
            tipRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
    }

    const collection = collections[place]
    const photo = focused?.photo
    const hints = focused
        ? touch
            ? ['Tap it again to open', 'Tap away to step back']
            : ['Click it again to open', 'Esc or click away to step back']
        : touch
        ? ['Swipe to walk round', 'Tap a photo to look closer']
        : ['Scroll or drag to walk round', 'Click a photo to look closer']

    return (
        <div className={styles.walk} onPointerMove={moveTip}>
            <div
                ref={stageRef}
                className={`${styles.stage} ${shown ? styles.stageShown : ''}`}
                aria-hidden="true"
            />
            {!shown && <p className={styles.loading}>Lighting the gallery…</p>}

            {landed && (
                <>
                    <div className={styles.captionShade} aria-hidden="true" />
                    <div
                        className={styles.caption}
                        key={photo ? photo.id : collection.slug}
                        aria-live="polite"
                    >
                        <p className={styles.kicker}>
                            {photo ? collection.title : 'You are walking past'}
                        </p>
                        <h2>{photo ? photo.title : collection.title}</h2>
                        {photo?.artist && (
                            <p className={styles.artist}>{photo.artist}</p>
                        )}
                        <p className={styles.captionText}>
                            {photo ? photo.description : collection.description}
                        </p>
                        <button
                            type="button"
                            className={styles.more}
                            onClick={() =>
                                photo
                                    ? onOpenPhoto(photo.id, rectOf)
                                    : onOpenCollection(collection.slug)
                            }
                        >
                            {photo ? 'Open the photo' : 'View the collection'} →
                        </button>
                    </div>
                    <div className={styles.walkNav}>
                        <button
                            type="button"
                            className={styles.round}
                            onClick={() => sceneRef.current?.jump(-1)}
                            aria-label="Previous collection"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <button
                            type="button"
                            className={styles.round}
                            onClick={() => sceneRef.current?.jump(1)}
                            aria-label="Next collection"
                        >
                            <ArrowRight size={18} />
                        </button>
                    </div>
                    <p className={styles.hint}>
                        {hints.map((line) => (
                            <span key={line}>{line}</span>
                        ))}
                    </p>
                </>
            )}

            <span
                ref={tipRef}
                className={`${styles.tip} ${
                    tip && landed && !touch ? styles.tipOn : ''
                }`}
                aria-hidden="true"
            >
                <span>{TIPS[tip] || ''}</span>
            </span>

            {/* The same photos for keyboards and screen readers; appears on focus */}
            <nav className={styles.index} aria-label="All photos">
                <ul>
                    {photos.map((p) => (
                        <li key={p.id}>
                            <button
                                type="button"
                                onClick={() => onOpenPhoto(p.id, null)}
                            >
                                {p.title}, {p.collection.title}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
    )
}
