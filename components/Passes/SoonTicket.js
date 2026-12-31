import styles from './SoonTicket.module.css'

const BULBS = Array.from({ length: 9 }, (_, i) => i)

/** Before the sale: a ticket under running stage bulbs that leads down to the lineup teaser. */
export default function SoonTicket() {
    return (
        <a href="#lineup" className={styles.ticket}>
            <span className={styles.bulbs} aria-hidden="true">
                {BULBS.map((bulb) => (
                    <i key={bulb} style={{ '--i': bulb }} />
                ))}
            </span>
            <span className={styles.main}>
                <strong>
                    {'Coming soon'.split(' ').map((word) => (
                        <span key={word}>{word} </span>
                    ))}
                </strong>
                <small>Passes drop here first</small>
            </span>
            <span className={styles.stub}>
                Peek at
                <br />
                the lineup
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M12 4v15M5 12l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </span>
        </a>
    )
}
