import Link from 'next/link'
import { magnetic } from './magnetic'
import styles from './HomePrimitives.module.css'

/**
 * Reusable marble-textured pill button used across Explore Events,
 * Gallery Filmstrip, Official Merchandise, and Aftermovie sections
 * to match Figma Frame 239568. Uses Next.js Link when href is supplied
 * so route transitions prefetch cleanly with zero navigation delay.
 */
export function MarbleButton({
    children,
    onClick,
    href,
    size = 'lg',
    className = '',
    ariaLabel,
    type = 'button',
    disabled = false,
}) {
    const textureSrc =
        size === 'sm'
            ? '/home27/merchandise/btn-marble.webp'
            : '/home27/gallery/btn-marble-lg.webp'

    const classes = [
        styles.marbleBtn,
        size === 'sm' ? styles.marbleBtnSm : styles.marbleBtnLg,
        className,
    ]
        .filter(Boolean)
        .join(' ')

    const inner = (
        <>
            <img
                src={textureSrc}
                alt=""
                aria-hidden="true"
                className={styles.marbleBg}
            />
            <span className={styles.marbleLabel}>{children}</span>
        </>
    )

    if (href && !disabled) {
        return (
            <Link
                href={href}
                prefetch
                className={classes}
                {...magnetic}
                aria-label={ariaLabel}
                onClick={onClick}
            >
                {inner}
            </Link>
        )
    }

    return (
        <button
            type={type}
            className={classes}
            {...(disabled ? {} : magnetic)}
            disabled={disabled}
            onClick={onClick}
            aria-label={ariaLabel}
        >
            {inner}
        </button>
    )
}

/**
 * Subtle viewfinder corner ticks layered on obsidian-textured sections
 * (Official Merchandise, Gallery, Aftermovie, Theme) matching Figma Frame 239568.
 */
export function SectionFrameMarks() {
    return (
        <div className={styles.frameMarks} aria-hidden="true">
            <span className={`${styles.mark} ${styles.topLeft}`} />
            <span className={`${styles.mark} ${styles.topRight}`} />
            <span className={`${styles.mark} ${styles.bottomLeft}`} />
            <span className={`${styles.mark} ${styles.bottomRight}`} />
        </div>
    )
}
