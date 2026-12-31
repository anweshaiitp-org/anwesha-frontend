import styles from './Developers.module.css'

/**
 * A photo placed by its face, so that all heads come out alike whatever the picture's crop.
 * Sizes are fractions of --u, the width of the frame it sits in.
 */
export default function Portrait({ photo, faceSize, faceY, alt = '' }) {
    if (!photo.face) {
        return (
            <img
                src={photo.src}
                alt={alt}
                className={styles.plainPhoto}
                draggable={false}
                referrerPolicy="no-referrer"
            />
        )
    }
    const [x, y, size] = photo.face
    // Never narrower than the frame: a picture's cut sides must not show
    const width = Math.max(1, (faceSize / size) * photo.aspect)
    const left = Math.min(0, Math.max(1 - width, 0.5 - x * width))
    const top = faceY - (y * width) / photo.aspect
    const of = (n) => `calc(var(--u) * ${n.toFixed(4)})`
    return (
        <img
            src={photo.src}
            alt={alt}
            draggable={false}
            style={{
                width: of(width),
                left: of(left),
                top: of(top),
                filter: photo.light ? `brightness(${photo.light})` : undefined,
            }}
        />
    )
}
