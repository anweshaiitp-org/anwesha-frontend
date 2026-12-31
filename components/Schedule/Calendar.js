import { useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { festStyles } from '../FestPage'
import { isPast, isToday } from './times'
import { copyPage, glideTo, turnPage } from './turnPage'
import styles from './Calendar.module.css'

const COLOURS = ['#17b3bd', '#ff5fa8', '#ffa31a']
const NAVBAR = 70

/** The colour of a page, `at` counts from 0. */
export const colourOf = (at) => COLOURS[at % COLOURS.length]

const datePart = (day, options) =>
    day.key
        ? new Date(`${day.key}T12:00:00+05:30`).toLocaleDateString('en-IN', {
              timeZone: 'Asia/Kolkata',
              ...options,
          })
        : ''

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const noteOf = (day, ready, now, ownIds) => {
    if (!ready) return ''
    if (isPast(day, now)) return 'Finished'
    if (day.count === 0) return 'Coming soon'
    const own = day.slots.filter((slot) => ownIds.has(slot.id)).length
    return `${plural(day.count, 'event')}${own ? `, ${own} yours` : ''}`
}

/**
 * A wall calendar with one page for each fest day. A click on the page folds it over the rings and shows the next day,
 * after the last day it goes back to the first. `children` is what is printed on the page.
 */
export default function Calendar({
    days,
    selected,
    ready,
    now,
    ownIds,
    onSelect,
    children,
}) {
    const rootRef = useRef(null)
    const pageRef = useRef(null)
    const layerRef = useRef(null)
    const stopRef = useRef(null)
    const glideRef = useRef(null)
    const at = days.indexOf(selected)
    const next = days[(at + 1) % days.length]
    const previous = days[at - 1]

    const stopAll = () => {
        stopRef.current?.()
        glideRef.current?.()
    }
    useEffect(() => stopAll, [])

    const goTo = (day) => {
        if (day === selected) return
        const calm = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        const back = days.indexOf(day) < at
        stopAll()
        const old = calm ? null : copyPage(pageRef.current)
        // The new page has to be there before the old one lifts
        rootRef.current.dataset.turned = ''
        flushSync(() => onSelect(day.number))
        if (old)
            stopRef.current = turnPage({
                layer: layerRef.current,
                leaf: back ? copyPage(pageRef.current) : old,
                under: back ? old : null,
                back,
                height: back ? old.height : pageRef.current.offsetHeight,
                styles,
            })
        // From the lower end of a long page, go up to where the new one starts
        const top = rootRef.current.getBoundingClientRect().top
        if (top >= NAVBAR) return
        const goal = window.scrollY + top - NAVBAR - 20
        if (calm) window.scrollTo({ top: goal, behavior: 'instant' })
        else glideRef.current = glideTo(goal)
    }

    // Only the empty paper turns the page: not the buttons, the table, or the end of selecting text
    const onPaper = (event) => {
        if (event.target.closest('button, a, [data-still]')) return
        if (window.getSelection()?.toString()) return
        goTo(next)
    }

    const weekday = datePart(selected, { weekday: 'long' })
    const month = datePart(selected, { month: 'long', year: 'numeric' })

    return (
        <section
            ref={rootRef}
            className={styles.calendar}
            aria-labelledby="day-title"
            aria-busy={!ready}
        >
            <div className={styles.pages}>
                {days.slice(at + 1).map((day, i) => (
                    <i
                        key={day.number}
                        className={styles.below}
                        style={{ '--n': i + 1 }}
                    />
                ))}
                {/* The page is also turned by the buttons below, so the keyboard needs nothing here */}
                <div ref={pageRef} className={styles.page} onClick={onPaper}>
                    <header
                        className={styles.band}
                        style={{ background: colourOf(at) }}
                    >
                        <b className={styles.number} aria-hidden="true">
                            {datePart(selected, { day: 'numeric' }) ||
                                selected.number}
                        </b>
                        <div className={styles.date}>
                            <h2
                                id="day-title"
                                className={festStyles.title}
                                aria-live="polite"
                            >
                                Day {selected.number}
                                {weekday && `, ${weekday}`}
                            </h2>
                            <p>
                                {[month, noteOf(selected, ready, now, ownIds)]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        </div>
                        <div
                            className={styles.days}
                            role="group"
                            aria-label="Choose a day"
                            data-still
                        >
                            {days.map((day) => (
                                <button
                                    key={day.number}
                                    type="button"
                                    aria-pressed={day === selected}
                                    aria-label={[
                                        `Day ${day.number}`,
                                        datePart(day, {
                                            weekday: 'long',
                                            day: 'numeric',
                                            month: 'long',
                                        }),
                                        noteOf(day, ready, now, ownIds),
                                    ]
                                        .filter(Boolean)
                                        .join(', ')}
                                    onClick={() => goTo(day)}
                                >
                                    <small>
                                        {ready && isToday(day, now)
                                            ? 'Today'
                                            : datePart(day, {
                                                  weekday: 'short',
                                              }) || 'Day'}
                                    </small>
                                    <b>
                                        {datePart(day, { day: 'numeric' }) ||
                                            day.number}
                                    </b>
                                </button>
                            ))}
                        </div>
                    </header>

                    <div className={styles.print}>{children}</div>

                    <footer className={styles.foot}>
                        {previous && (
                            <button
                                type="button"
                                className={styles.previous}
                                onClick={() => goTo(previous)}
                            >
                                ← Day {previous.number}
                            </button>
                        )}
                        {next !== selected && (
                            <button
                                type="button"
                                className={styles.next}
                                onClick={() => goTo(next)}
                            >
                                {previous && next === days[0]
                                    ? 'Back to day 1'
                                    : `Turn to day ${next.number}`}
                            </button>
                        )}
                    </footer>
                </div>
                <div
                    ref={layerRef}
                    className={styles.layer}
                    aria-hidden="true"
                    inert=""
                />
                <div className={styles.rings} aria-hidden="true" />
            </div>
        </section>
    )
}
