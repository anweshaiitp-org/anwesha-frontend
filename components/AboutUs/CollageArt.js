import styles from '../../styles/aboutUs.module.css'

const GREY = '/home27/hero/festival-collage-base-md.webp'
const COLOUR = '/home27/profile/collage-color.webp'

/**
 * One part of the festival collage, grey underneath and colour on top. `crop` is [x, y, width, height] as shares of
 * the whole picture, which is 16:9.
 */
export function CollageWindow({ crop, className = '', label, tint = '', children }) {
    const [x, y, w, h] = crop
    const place = { width: `${100 / w}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }
    return (
        <div
            className={`${styles.window} ${className}`}
            style={{ aspectRatio: `${w * 16} / ${h * 9}` }}
            data-tint={tint}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : 'true'}
        >
            <img src={GREY} alt="" style={place} loading="lazy" />
            <img src={COLOUR} alt="" style={place} loading="lazy" className={styles.colour} />
            {children}
        </div>
    )
}
