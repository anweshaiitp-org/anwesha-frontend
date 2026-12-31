import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Card, festStyles } from '../FestPage'
import { clashOf, clock, stateOf, timeText } from './times'
import styles from './Schedule.module.css'

const KINDS = {
    competition: 'Competition',
    show: 'Show',
    workshop: 'Workshop',
}

const noteOf = (state, own) => {
    if (state === 'over') return 'This event is over.'
    if (own)
        return 'You have joined this event. Bring your ticket and college ID card.'
    if (state === 'now' || state === 'started')
        return 'This has already started.'
    return 'The rules, the fee and how to join are on the event page.'
}

/** One event in a pop-up. The browser keeps the keyboard inside it, closes it with Escape and gives the focus back. */
export default function EventCard({ slot, day, now, ownIds, onClose }) {
    const dialogRef = useRef(null)

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog.open) dialog.showModal()
        return () => dialog.close()
    }, [])

    const own = ownIds.has(slot.id)
    const state = stateOf(slot, day, now)
    const clash =
        !own &&
        state === 'later' &&
        clashOf(
            slot,
            day.slots.filter((other) => ownIds.has(other.id))
        )

    const together = day.slots.filter(
        (other) =>
            other !== slot &&
            typeof slot.begin === 'number' &&
            other.begin === slot.begin
    )

    return (
        <dialog
            ref={dialogRef}
            className={styles.pop}
            aria-labelledby="event-card-title"
            onClose={onClose}
            onClick={(event) =>
                event.target === event.currentTarget && onClose()
            }
        >
            <Card accent="#ef0f7e">
                <h2 id="event-card-title">{slot.title}</h2>
                <p>{slot.category}</p>
                <dl className={festStyles.details}>
                    <div>
                        <dt>Day</dt>
                        <dd>
                            {[`Day ${day.number}`, day.date]
                                .filter(Boolean)
                                .join(', ')}
                        </dd>
                    </div>
                    <div>
                        <dt>Time</dt>
                        <dd>{timeText(slot)}</dd>
                    </div>
                    <div>
                        <dt>Place</dt>
                        <dd>{slot.venues.join(', ') || 'Not fixed yet'}</dd>
                    </div>
                    <div>
                        <dt>Kind</dt>
                        <dd>{KINDS[slot.kind]}</dd>
                    </div>
                </dl>
                {together.length > 0 && (
                    <div className={styles.together}>
                        <h3>Also starts at {clock(slot.begin)}</h3>
                        <ul>
                            {together.map((other) => (
                                <li key={other.id}>
                                    <b>{other.title}</b>
                                    {other.venues.join(', ') ||
                                        'Place not fixed yet'}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                {clash && (
                    <p className={festStyles.warn}>
                        At the same time as {clash.title}, which you have
                        joined.
                    </p>
                )}
                <p className={styles.note}>{noteOf(state, own)}</p>
                <Link
                    className={festStyles.big}
                    href={own ? '/profile#ticket' : slot.href}
                >
                    {own ? 'See my ticket' : 'Open the event page'}
                </Link>
                <button
                    type="button"
                    className={`${festStyles.link} ${styles.close}`}
                    onClick={onClose}
                >
                    Close
                </button>
            </Card>
        </dialog>
    )
}
