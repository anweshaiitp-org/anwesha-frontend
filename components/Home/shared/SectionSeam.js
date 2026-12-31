import styles from './SectionSeam.module.css'

/**
 * A soft fade through the night between two homepage sections, so their backgrounds never
 * meet in a hard line. `above` and `below` set how far (px) the fade reaches into each side.
 */
export default function SectionSeam({ above = 80, below = 80 }) {
    return (
        <div
            className={styles.seam}
            style={{ '--above': `${above}px`, '--below': `${below}px` }}
            aria-hidden="true"
        >
            <span className={styles.fade} />
        </div>
    )
}
