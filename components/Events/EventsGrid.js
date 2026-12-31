import EventCard from './EventCard'
import styles from '../../styles/events.module.css'

/**
 * Three cards in a row, two on tablets and phones, with a pair of glowing golden lines behind every row. The styles
 * decide how many, so the first drawing is right on every screen. The first card of a row carries its lines.
 */
function Rows({ children }) {
    return (
        <div className={styles.gridRows}>
            <div className={styles.grid}>
                {children.map((card, index) => (
                    <div key={card.key} className={styles.gridCell}>
                        {(index % 3 === 0 || index % 2 === 0) && (
                            <span className={styles.rowGoldLines} aria-hidden="true">
                                <span className={`${styles.goldLineBar} ${styles.goldLineTop}`} />
                                <span className={`${styles.goldLineBar} ${styles.goldLineBottom}`} />
                            </span>
                        )}
                        {card}
                    </div>
                ))}
            </div>
        </div>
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
                    <div role="status" aria-label="Loading events">
                        <Rows>
                            {Array.from({ length: 6 }, (_, index) => (
                                <div key={index} className={styles.skeletonCard} aria-hidden="true" />
                            ))}
                        </Rows>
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
                    <Rows>
                        {events.map((ev, index) => (
                            <EventCard key={ev.id} event={ev} variant="grid" eager={index < 3} />
                        ))}
                    </Rows>
                )}
            </div>
        </section>
    )
}
