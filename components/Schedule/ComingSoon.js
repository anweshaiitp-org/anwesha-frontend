import Link from 'next/link'
import { festStyles } from '../FestPage'
import { colourOf } from './Calendar'
import styles from './ComingSoon.module.css'

const MARKS = Array.from({ length: 12 }, (_, i) => i * 30)

/** On the page of a day that has no timetable yet. */
export default function ComingSoon({ day }) {
    return (
        <div className={styles.soon}>
            <svg
                viewBox="-100 -100 200 200"
                style={{ '--day': colourOf(day.number - 1) }}
                aria-hidden="true"
            >
                <circle className={styles.face} r="92" />
                {MARKS.map((angle) => (
                    <path
                        key={angle}
                        d={angle % 90 ? 'M0-80V-74' : 'M0-80V-68'}
                        transform={`rotate(${angle})`}
                    />
                ))}
                <path className={styles.hour} d="M0 8V-42" />
                <path className={styles.minute} d="M0 12V-62" />
                <circle className={styles.pin} r="7" />
            </svg>
            <div>
                <h3>Schedule coming soon</h3>
                <p>
                    We are still fixing the events of day {day.number}. Times
                    and places will show here as soon as they are ready.
                </p>
                <Link className={festStyles.button} href="/events">
                    See all events
                </Link>
            </div>
        </div>
    )
}
