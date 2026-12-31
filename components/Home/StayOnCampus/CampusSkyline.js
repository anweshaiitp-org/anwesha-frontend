import React from 'react'
import styles from './StayOnCampus.module.css'

// Full-width campus skyline behind Basic Stay; [x, width, height, floors, windows per floor] in 1600 x 320, ground at y = 320.
const FAR = [
    [40, 150, 120, 4, 6],
    [214, 90, 176, 6, 3],
    [330, 190, 104, 3, 8],
    [548, 120, 146, 5, 4],
    [690, 155, 110, 3, 6],
    [870, 135, 158, 5, 5],
    [1030, 165, 118, 4, 6],
    [1220, 148, 142, 5, 5],
    [1392, 86, 178, 6, 3],
    [1492, 190, 116, 3, 8],
]
const NEAR = [
    [-20, 200, 92, 3, 7],
    [250, 130, 118, 4, 5],
    [420, 165, 96, 3, 6],
    [950, 145, 106, 4, 5],
    [1135, 170, 92, 3, 6],
    [1310, 112, 128, 4, 4],
    [1436, 210, 88, 3, 8],
]

// Fixed pattern (not random) so the server and browser draw the same windows.
const isLit = (b, f, w) => (b * 7 + f * 5 + w * 3) % 4 !== 0

function Blocks({ blocks, fill, light, seed }) {
    return blocks.map(([x, w, h, floors, cols], b) => {
        const cw = w / (cols + 0.6)
        const fh = (h - 16) / floors
        return (
            <g key={x}>
                <rect x={x} y={320 - h} width={w} height={h} fill={fill} />
                <rect x={x - 4} y={320 - h - 5} width={w + 8} height="6" fill={fill} />
                {Array.from({ length: floors * cols }, (_, i) => {
                    const f = Math.floor(i / cols)
                    const c = i % cols
                    if (!isLit(b + seed, f, c)) return null
                    return (
                        <rect
                            key={i}
                            className={(i + b) % 5 === 0 ? styles.windowBlink : undefined}
                            style={(i + b) % 5 === 0 ? { animationDelay: `${(i % 7) * -1.3}s` } : undefined}
                            x={x + cw * (c + 0.5)}
                            y={320 - h + 12 + fh * f}
                            width={cw * 0.5}
                            height={fh * 0.46}
                            fill={light}
                        />
                    )
                })}
            </g>
        )
    })
}

/** Far edge of the campus: hostel blocks at two depths and the fest stage glowing between them. */
export default function CampusSkyline() {
    return (
        <>
            <svg className={styles.skyline} data-stay-depth="-4" viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <defs>
                    <linearGradient id="stayBeam" x1="0" x2="0" y1="1" y2="0">
                        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.5" />
                        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="stayBeamPink" x1="0" x2="0" y1="1" y2="0">
                        <stop offset="0" stopColor="#ff6fb5" stopOpacity="0.5" />
                        <stop offset="1" stopColor="#ff6fb5" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id="stayStageGlow">
                        <stop offset="0" stopColor="#ffb35c" stopOpacity="0.55" />
                        <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <ellipse cx="770" cy="300" rx="330" ry="120" fill="url(#stayStageGlow)" />
                <path className={styles.beamA} d="M690,300 L560,0 L640,0 Z" fill="url(#stayBeam)" />
                <path className={styles.beamB} d="M770,300 L730,-20 L810,-20 Z" fill="url(#stayBeamPink)" />
                <path className={styles.beamA} d="M850,300 L900,0 L980,0 Z" fill="url(#stayBeam)" />
                <Blocks blocks={FAR} fill="#1d2566" light="#5f6bb8" seed={0} />
            </svg>
            <svg className={styles.skyline} data-stay-depth="-8" viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <Blocks blocks={NEAR} fill="#11173f" light="#f0b45e" seed={2} />
            </svg>
        </>
    )
}
