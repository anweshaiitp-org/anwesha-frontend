import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { DEFAULT_POSTER, isS3PosterKey } from './eventsData'
import styles from '../../styles/events.module.css'

export default function EventCard({ event, variant = 'grid', eager = false }) {
    const initialSrc = event.poster || ''
    const [imgSrc, setImgSrc] = useState(initialSrc || DEFAULT_POSTER)
    const [imgFailed, setImgFailed] = useState(false)
    const retriedRef = useRef(false)

    useEffect(() => {
        let cancelled = false
        retriedRef.current = false

        if (event.poster) {
            setImgSrc(event.poster)
            setImgFailed(false)
            return undefined
        }

        const targetId = event.id || event._id
        if (targetId && isS3PosterKey(event.rawPosterKey)) {
            const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
            setImgSrc('')
            setImgFailed(false)
            fetch(`${host}/events/${encodeURIComponent(targetId)}/poster`)
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (cancelled) return
                    if (data?.success && data?.url) {
                        setImgSrc(data.url)
                    } else {
                        setImgFailed(true)
                    }
                })
                .catch(() => {
                    if (!cancelled) setImgFailed(true)
                })
            return () => {
                cancelled = true
            }
        }

        setImgSrc(DEFAULT_POSTER)
        setImgFailed(false)
        return undefined
    }, [event.poster, event.rawPosterKey, event.id, event._id])

    const isPlaceholder = imgFailed || !imgSrc || imgSrc === DEFAULT_POSTER

    const handleImageError = () => {
        const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
        const targetId = event.id || event._id
        if (targetId && !retriedRef.current) {
            retriedRef.current = true
            fetch(`${host}/events/${encodeURIComponent(targetId)}/poster?fresh=true`)
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data?.success && data?.url) {
                        setImgSrc(data.url)
                    } else {
                        setImgFailed(true)
                    }
                })
                .catch(() => {
                    setImgFailed(true)
                })
        } else {
            setImgFailed(true)
        }
    }

    const subtitle = event.subtitle || event.club || ''

    const cardClass = [
        styles.posterCard,
        variant === 'spotlight-center' && styles.spotlightCenter,
        variant === 'spotlight-side' && styles.spotlightSide,
        variant === 'grid-center-top' && styles.gridCenterTop,
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <article className={cardClass}>
            <Link
                href={event.href}
                className={styles.posterLink}
                aria-label={`${event.title}${subtitle ? ` — ${subtitle}` : ''}`}
            >
                {isPlaceholder ? (
                    <div className={styles.posterFallback}>
                        <span className={styles.posterFallbackTitle}>{event.title}</span>
                        <span className={styles.posterFallbackSub}>
                            {subtitle || 'Poster coming soon'}
                        </span>
                    </div>
                ) : (
                    <>
                        <img
                            src={imgSrc}
                            alt={`${event.title}${subtitle ? ` — ${subtitle}` : ''}`}
                            loading={eager ? 'eager' : 'lazy'}
                            onError={handleImageError}
                            className={styles.posterImage}
                        />
                        <div className={styles.posterScrim} aria-hidden="true" />
                        <div className={styles.posterCaption}>
                            <h3 className={styles.posterTitle}>{event.title}</h3>
                            {subtitle && (
                                <p className={styles.posterSubtitle}>{subtitle}</p>
                            )}
                        </div>
                    </>
                )}
            </Link>
        </article>
    )
}
