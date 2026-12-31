import { X } from 'lucide-react'
import EventCard from './EventCard'
import styles from '../../styles/events.module.css'

export default function EventsHero({
    searchQuery,
    onSearchChange,
    spotlightEvents,
    isSearching,
    loading,
    hasResults,
}) {
    const showSpotlight = !loading && spotlightEvents.length > 0

    return (
        <section className={styles.events1Section} aria-label="Explore the events">
            <div className={styles.events1Inner}>
                <h1 className={styles.heroHeading}>Explore the Events</h1>

                <div className={styles.searchWrap}>
                    <div className={styles.searchBox}>
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search Events"
                            aria-label="Search Events"
                            className={styles.searchInput}
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                className={styles.searchClear}
                                aria-label="Clear search"
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        ) : (
                            <img
                                src="/events/search_icon.svg"
                                alt=""
                                width={22}
                                height={22}
                                className={styles.searchIcon}
                                aria-hidden="true"
                            />
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className={styles.spotlightRow} aria-hidden="true">
                        <div className={`${styles.skeletonCard} ${styles.skeletonSide}`} />
                        <div className={`${styles.skeletonCard} ${styles.skeletonCenter}`} />
                        <div className={`${styles.skeletonCard} ${styles.skeletonSide}`} />
                    </div>
                ) : isSearching && !hasResults ? (
                    <div className={styles.searchEmpty} role="status" aria-live="polite">
                        <p>No events found for &ldquo;{searchQuery.trim()}&rdquo;.</p>
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className={styles.clearLinkBtn}
                        >
                            Clear search
                        </button>
                    </div>
                ) : showSpotlight ? (
                    <div className={styles.spotlightRow}>
                        {spotlightEvents.slice(0, 3).map((ev, index) => {
                            const total = Math.min(spotlightEvents.length, 3)
                            const isCenter =
                                (total === 3 && index === 1) ||
                                (total === 1 && index === 0)
                            return (
                                <EventCard
                                    key={ev.id}
                                    event={ev}
                                    variant={isCenter ? 'spotlight-center' : 'spotlight-side'}
                                    eager
                                />
                            )
                        })}
                    </div>
                ) : null}
            </div>
        </section>
    )
}
