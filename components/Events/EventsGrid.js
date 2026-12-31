import { useEffect, useMemo, useState } from 'react'
import EventCard from './EventCard'
import styles from '../../styles/events.module.css'

function RowGoldLines() {
    return (
        <span className={styles.rowGoldLines} aria-hidden="true">
            <span className={`${styles.goldLineBar} ${styles.goldLineTop}`} />
            <span className={`${styles.goldLineBar} ${styles.goldLineBottom}`} />
        </span>
    )
}

export default function EventsGrid({
    events,
    loading,
    error,
    isSearching,
    searchQuery,
    onResetSearch,
    onRetry,
}) {
    // 3 cards per row on desktop (matching Figma), 2 cards per row on tablet/phone
    // so every row keeps its paired glowing golden horizontal lines edge-to-edge.
    const [cols, setCols] = useState(3)

    useEffect(() => {
        if (typeof window === 'undefined') return
        const mq = window.matchMedia('(max-width: 900px)')
        const sync = () => setCols(mq.matches ? 2 : 3)
        sync()
        if (mq.addEventListener) {
            mq.addEventListener('change', sync)
            return () => mq.removeEventListener('change', sync)
        }
        mq.addListener(sync)
        return () => mq.removeListener(sync)
    }, [])

    const rows = useMemo(() => {
        const chunked = []
        for (let i = 0; i < events.length; i += cols) {
            chunked.push(events.slice(i, i + cols))
        }
        return chunked
    }, [events, cols])

    return (
        <section
            id="events-grid"
            className={styles.events2Section}
            aria-labelledby="events-grid-heading"
        >
            <div className={styles.events2Inner}>
                <h2 id="events-grid-heading" className={styles.allEventsHeading}>
                    {isSearching ? 'Matching Events' : 'All Events'}
                </h2>

                {loading ? (
                    <div className={styles.gridRows} role="status" aria-label="Loading events">
                        {Array.from({ length: 3 }).map((_, rowIdx) => (
                            <div key={rowIdx} className={styles.gridRow}>
                                <RowGoldLines />
                                <div className={styles.grid}>
                                    {Array.from({ length: cols }).map((__, colIdx) => (
                                        <div
                                            key={colIdx}
                                            className={styles.skeletonCard}
                                            aria-hidden="true"
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className={styles.stateBox} role="alert">
                        <h3>Could not load events</h3>
                        <p>{error}</p>
                        {onRetry && (
                            <button type="button" onClick={onRetry} className={styles.stateBtn}>
                                Try again
                            </button>
                        )}
                    </div>
                ) : events.length === 0 ? (
                    <div className={styles.stateBox} role="status">
                        <h3>{isSearching ? 'No matching events' : 'Events coming soon'}</h3>
                        <p>
                            {isSearching
                                ? `No events matched "${searchQuery.trim()}". Try another keyword.`
                                : 'Our team is finalizing the Anwesha 2027 events lineup. Check back shortly.'}
                        </p>
                        {isSearching && onResetSearch && (
                            <button type="button" onClick={onResetSearch} className={styles.stateBtn}>
                                Show all events
                            </button>
                        )}
                    </div>
                ) : (
                    <div className={styles.gridRows}>
                        {rows.map((rowEvents, rowIdx) => (
                            <div key={rowIdx} className={styles.gridRow}>
                                <RowGoldLines />
                                <div className={styles.grid}>
                                    {rowEvents.map((ev, colIdx) => (
                                        <EventCard
                                            key={ev.id}
                                            event={ev}
                                            variant="grid"
                                            eager={rowIdx === 0 && colIdx < 3}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}
