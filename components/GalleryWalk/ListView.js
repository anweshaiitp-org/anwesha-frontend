import { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { cropStyle, hasWebGL, prefersCalm, ratioOf, urlOf } from './photo'
import styles from './GalleryWalk.module.css'

const STAGGER_MS = 90

export default function ListView({
    collections,
    startAt,
    paused,
    onOpenPhoto,
}) {
    const scrollerRef = useRef(null)
    const contentRef = useRef(null)
    const motionRef = useRef(null)

    // Rows reveal once, one after another, as they come into view.
    useEffect(() => {
        const scroller = scrollerRef.current
        if (startAt) {
            const section = scroller.querySelector(`[data-slug="${startAt}"]`)
            if (section) scroller.scrollTop = section.offsetTop - 60
        }
        scroller.focus({ preventScroll: true })

        const seen = new IntersectionObserver(
            (entries) => {
                entries
                    .filter((e) => e.isIntersecting)
                    .sort(
                        (a, b) =>
                            a.boundingClientRect.top - b.boundingClientRect.top
                    )
                    .forEach(({ target }, i) => {
                        target.style.setProperty(
                            '--delay',
                            `${i * STAGGER_MS}ms`
                        )
                        target.dataset.shown = String(
                            performance.now() + i * STAGGER_MS
                        )
                        seen.unobserve(target)
                    })
            },
            { root: scroller, rootMargin: '0px 0px -6% 0px', threshold: 0.1 }
        )
        scroller
            .querySelectorAll('[data-reveal]')
            .forEach((el) => seen.observe(el))
        return () => seen.disconnect()
    }, [startAt])

    // The WebGL layer is an enhancement: without it the CSS reveals above still run.
    useEffect(() => {
        if (prefersCalm() || !hasWebGL()) return undefined
        let gone = false
        import('./listMotion')
            .then(({ createListMotion }) => {
                if (gone) return
                motionRef.current = createListMotion({
                    scroller: scrollerRef.current,
                    content: contentRef.current,
                    canvasClass: styles.motionCanvas,
                })
            })
            .catch((err) =>
                console.warn('Gallery list motion unavailable:', err)
            )
        return () => {
            gone = true
            motionRef.current?.dispose()
            motionRef.current = null
        }
    }, [])

    useEffect(() => {
        motionRef.current?.setPaused(paused)
    }, [paused])

    const rectOf = (id) =>
        scrollerRef.current
            ?.querySelector(`[data-photo="${id}"]`)
            ?.getBoundingClientRect()

    return (
        <div ref={scrollerRef} className={styles.list} tabIndex={-1}>
            <div ref={contentRef} className={styles.listContent}>
                {collections.map((collection) => (
                    <section
                        key={collection.slug}
                        data-slug={collection.slug}
                        className={styles.section}
                        aria-labelledby={`list-${collection.slug}`}
                    >
                        <header className={styles.sectionHead} data-reveal="">
                            <h2 id={`list-${collection.slug}`} data-gl="text">
                                {collection.title}
                            </h2>
                            <p>{collection.description}</p>
                        </header>
                        <ul className={styles.rows}>
                            {collection.photos.map((photo) => (
                                <li key={photo.id} data-reveal="">
                                    <button
                                        type="button"
                                        className={styles.row}
                                        onClick={() =>
                                            onOpenPhoto(photo.id, rectOf)
                                        }
                                    >
                                        <span
                                            className={styles.thumb}
                                            data-gl="image"
                                            data-photo={photo.id}
                                            data-src={urlOf(photo)}
                                            data-border={photo.border || 0}
                                            style={{
                                                aspectRatio: ratioOf(photo),
                                            }}
                                        >
                                            <img
                                                src={urlOf(photo)}
                                                alt={photo.alt}
                                                decoding="async"
                                                style={cropStyle(photo)}
                                            />
                                        </span>
                                        <span className={styles.rowText}>
                                            <span
                                                className={styles.rowTitle}
                                                data-gl="text"
                                            >
                                                {photo.title}
                                            </span>
                                            {photo.artist && (
                                                <span className={styles.artist}>
                                                    {photo.artist}
                                                </span>
                                            )}
                                            <span
                                                className={
                                                    styles.rowDescription
                                                }
                                            >
                                                {photo.description}
                                            </span>
                                        </span>
                                        <ArrowRight
                                            className={styles.go}
                                            size={20}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    )
}
