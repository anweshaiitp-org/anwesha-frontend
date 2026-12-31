import React, { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SpecialEventFeature from '../../SpecialEvent/SpecialEventFeature'
import { SectionFrameMarks } from '../shared/HomePrimitives'
import { useSpecialEvents } from '../../../lib/useFestCatalog'
import styles from './SpecialEventsSection.module.css'

/**
 * Dynamic Special Events wrapper for the Anwesha '27 homepage.
 * Reuses useSpecialEvents() and SpecialEventFeature; supports cycling when
 * several exist. Loading, failed and empty are separate states: only a confirmed empty
 * answer from the API hides the section.
 */
export default function SpecialEventsSection() {
    const { events, loading, error, refresh } = useSpecialEvents()
    const [activeIndex, setActiveIndex] = useState(0)

    const total = Array.isArray(events) ? events.length : 0

    if (!loading && !error && total === 0) return null

    const safeIndex = total > 0 ? activeIndex % total : 0
    const currentEvent = total > 0 ? events[safeIndex] : null

    const handlePrev = () => {
        if (total < 2) return
        setActiveIndex((prev) => (prev - 1 + total) % total)
    }

    const handleNext = () => {
        if (total < 2) return
        setActiveIndex((prev) => (prev + 1) % total)
    }

    return (
        <div id="special-events" className={styles.wrapper}>
            <div className={styles.ambientGlow} aria-hidden="true" />
            <SectionFrameMarks />

            <div className={styles.content}>
                {loading ? (
                    <div className={styles.statusBox} aria-live="polite">
                        <span className={styles.statusEyebrow}>Featured Spotlight</span>
                        <p className={styles.statusText}>Loading special event…</p>
                    </div>
                ) : error ? (
                    <div className={styles.statusBox} role="alert">
                        <p className={styles.statusText}>Special events could not be loaded.</p>
                        <button type="button" className={styles.retryBtn} onClick={refresh}>
                            Try again
                        </button>
                    </div>
                ) : (
                    <>
                        {total > 1 && (
                            <>
                                <button
                                    type="button"
                                    className={`${styles.navBtn} ${styles.navPrev}`}
                                    onClick={handlePrev}
                                    aria-label="Previous special event"
                                >
                                    <ChevronLeft size={22} />
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.navBtn} ${styles.navNext}`}
                                    onClick={handleNext}
                                    aria-label="Next special event"
                                >
                                    <ChevronRight size={22} />
                                </button>
                            </>
                        )}
                        <SpecialEventFeature
                            key={currentEvent?.id || currentEvent?._id || safeIndex}
                            event={currentEvent}
                        />
                    </>
                )}
            </div>
        </div>
    )
}
