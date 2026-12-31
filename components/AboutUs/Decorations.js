import styles from '../../styles/aboutUs.module.css'

/** A round stamp whose lettering turns around "Since 2010". */
export function SinceStamp() {
    return (
        <svg className={styles.stamp} viewBox="0 0 160 160" aria-hidden="true">
            <circle cx="80" cy="80" r="78" fill="#0a7f76" />
            <g className={styles.stampRing}>
                <path id="stamp-line" d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0" fill="none" />
                <text>
                    <textPath href="#stamp-line" textLength="370">
                        Socio-Cultural-Management Extravaganza •
                    </textPath>
                </text>
            </g>
            <circle cx="80" cy="80" r="47" fill="none" stroke="#ffbe5c" strokeWidth="2" strokeDasharray="5 5" />
            <text x="80" y="72" textAnchor="middle" className={styles.stampSmall}>
                Since
            </text>
            <text x="80" y="102" textAnchor="middle" className={styles.stampYear}>
                2010
            </text>
        </svg>
    )
}

/** Notes that rise out of the radio. */
export function Radio() {
    return (
        <span className={styles.radio} aria-hidden="true">
            <i>♪</i>
            <i>♫</i>
            <i>♪</i>
            <i>♬</i>
            <img src="/assets/about/vintage-radio-tight.webp" alt="" loading="lazy" />
        </span>
    )
}

const BARS = Array.from({ length: 44 }, (_, index) => index)

/** The radio's sound, as a row of bars. They rise where the pointer is (useLively gives `--x`). */
export function SoundWave() {
    return (
        <div className={styles.wave} data-zone data-sound={BARS.length} aria-hidden="true">
            {BARS.map((bar) => (
                <span key={bar} style={{ '--n': bar }}>
                    <i />
                </span>
            ))}
        </div>
    )
}

const BLADES = ['#cf3a17', '#ffa31a', '#0a7f76', '#f3dfbd', '#cf3a17', '#ffa31a', '#0a7f76', '#f3dfbd']

/** A camera lens over the round window. Its shutter blades open, and its ring turns, as the reader scrolls. */
export function Lens() {
    return (
        <svg className={styles.lens} viewBox="-120 -120 240 240" data-tint="lens" aria-hidden="true">
            <clipPath id="lens-glass">
                <circle r="101" />
            </clipPath>
            <g clipPath="url(#lens-glass)">
                <g className={styles.shutter}>
                    {BLADES.map((colour, blade) => (
                        <g key={blade} transform={`rotate(${blade * 45})`}>
                            <path d="M0 0H300V-300Z" fill={colour} className={styles.blade} />
                        </g>
                    ))}
                </g>
            </g>
            <g className={styles.lensRing}>
                <circle r="108" stroke="#2a1c16" strokeWidth="17" />
                <circle r="108" stroke="#f3dfbd" strokeWidth="7" strokeDasharray="1.6 9.71" />
                <circle r="116" stroke="#ffa31a" strokeWidth="2" />
                <path d="M0 -114l5 9h-10Z" fill="#ff7a45" />
            </g>
        </svg>
    )
}

/** Paper lanterns drifting up behind a scene. */
export function Lanterns() {
    return (
        <div className={styles.lanterns} data-zone aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((lantern) => (
                <svg key={lantern} viewBox="-30 -24 100 100">
                    <path d="M8 6h24l5 34q-17 8-34 0Z" fill="#ff8a2b" />
                    <path d="M14 6h12l2 37q-8 1-16 0Z" fill="#ffc966" />
                    <ellipse cx="20" cy="41" rx="12" ry="4" fill="#fff0bd" />
                </svg>
            ))}
        </div>
    )
}

/** Scraps of coloured paper falling through the hero. */
export function Confetti() {
    return (
        <div className={styles.confetti} data-zone aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((scrap) => (
                <i key={scrap} style={{ '--n': scrap }} />
            ))}
        </div>
    )
}
