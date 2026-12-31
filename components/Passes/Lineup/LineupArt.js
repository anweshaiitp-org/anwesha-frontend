/** Cut-paper artwork for the lineup sections. All of it is decorative. */

const INK = '#11182d'
const TEAL = '#075575'
const CREAM = '#fff0d7'
const ORANGE = '#ff9826'
const MAGENTA = '#d52c72'
const TURQUOISE = '#159a9c'

const round = (value) => Math.round(value * 10) / 10

/** The same "random" numbers on the server and in the browser. */
const noise = (seed) => {
    let state = seed
    return () => {
        state = (state * 16807) % 2147483647
        return state / 2147483647
    }
}

/** A closed outline around 0,0 whose edge looks torn by hand. */
const tornDisc = (radius, seed, wobble = 0.07, points = 64) => {
    const next = noise(seed)
    const spots = Array.from({ length: points }, (_, i) => {
        const angle = (i / points) * Math.PI * 2
        const reach = radius * (1 + Math.sin(angle * 3 + seed) * wobble + (next() - 0.5) * 0.035)
        return `${round(Math.cos(angle) * reach)} ${round(Math.sin(angle) * reach)}`
    })
    return `M${spots.join('L')}Z`
}

/** Print dots that shrink away from the centre. */
const halftone = (radius, step, biggest) => {
    let path = ''
    for (let row = 0, y = -radius; y <= radius; y += step * 0.866, row++) {
        for (let x = -radius + (row % 2 ? step / 2 : 0); x <= radius; x += step) {
            const size = biggest * (1 - Math.hypot(x, y) / radius)
            if (size > 0.7) path += `M${round(x - size)} ${round(y)}a${round(size)} ${round(size)} 0 1 0 ${round(size * 2)} 0a${round(size)} ${round(size)} 0 1 0 ${round(-size * 2)} 0`
        }
    }
    return path
}

const rays = (count, inner, outer) =>
    Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2
        const half = (Math.PI / count) * 0.5
        const at = (reach, turn) => `${round(Math.cos(turn) * reach)} ${round(Math.sin(turn) * reach)}`
        return `M${at(inner, angle - half)}L${at(outer, angle - half)}L${at(outer, angle + half)}L${at(inner, angle + half)}Z`
    }).join('')

const starburst = (points, outer, inner) =>
    `M${Array.from({ length: points * 2 }, (_, i) => {
        const angle = (i / points) * Math.PI
        const reach = i % 2 ? inner : outer
        return `${round(Math.cos(angle) * reach)} ${round(Math.sin(angle) * reach)}`
    }).join('L')}Z`

const DOTS = halftone(230, 17, 9.5)
const RAYS = rays(18, 205, 270)
const BURST = starburst(16, 250, 178)
const BADGE = starburst(14, 50, 41)
const DISC = tornDisc(205, 7)
const SCRAP = tornDisc(225, 41, 0.13)
const SCRAP_EDGE = tornDisc(236, 41, 0.13)
const BLOT = tornDisc(215, 23, 0.1)
const BLOT_EDGE = tornDisc(226, 23, 0.1)

const Art = ({ className, children }) => (
    <svg className={className} viewBox="-280 -280 560 560" aria-hidden="true" focusable="false">
        {children}
    </svg>
)

const Vinyl = ({ r = 200, label = ORANGE }) => (
    <g>
        <circle r={r} fill={INK} stroke={CREAM} strokeWidth="3" />
        {[0.86, 0.72, 0.58, 0.46].map((share, i) => (
            <circle key={share} r={r * share} fill="none" stroke="#5f7396" strokeWidth="2" strokeDasharray={`${r * share * 2.2} ${r * share * 0.7}`} transform={`rotate(${i * 50})`} />
        ))}
        <circle r={r * 0.33} fill={label} />
        <path d={`M0 ${-r * 0.33}A${r * 0.33} ${r * 0.33} 0 0 1 ${r * 0.33} 0H0Z`} fill={CREAM} />
        <circle r={r * 0.05} fill={INK} />
    </g>
)

/** One backdrop per artwork name. `spin` marks the part that turns slowly. */
export function Backdrop({ art, className, spin }) {
    switch (art) {
        case 'sun':
            return (
                <Art className={className}>
                    <path className={spin} d={RAYS} fill={ORANGE} />
                    <path d={DISC} fill={ORANGE} />
                    <path d={DOTS} fill="#e0610f" transform="translate(50 60) scale(.62)" />
                </Art>
            )
        case 'burst':
            return (
                <Art className={className}>
                    <path className={spin} d={BURST} fill={MAGENTA} />
                    <path d={DOTS} fill="#8f1249" transform="translate(-20 50) scale(.72)" />
                </Art>
            )
        case 'dots':
            return (
                <Art className={className}>
                    <path d={BLOT_EDGE} fill={CREAM} />
                    <path d={BLOT} fill={TURQUOISE} />
                    <path className={spin} d={DOTS} fill={TEAL} transform="scale(.9)" />
                </Art>
            )
        case 'record':
            return (
                <Art className={className}>
                    <path d={DISC} fill={ORANGE} transform="translate(-40 -10) scale(1.08)" />
                    <g transform="translate(96 -84) scale(.86)">
                        <g className={spin}>
                            <Vinyl label={MAGENTA} />
                        </g>
                    </g>
                    <path d={DOTS} fill="#e0610f" transform="translate(-110 90) scale(.6)" />
                </Art>
            )
        case 'waves':
            return (
                <Art className={className}>
                    <path d={SCRAP_EDGE} fill="#fffaf0" />
                    <path d={SCRAP} fill={MAGENTA} />
                    <g fill="none" stroke={CREAM} strokeWidth="9" strokeLinecap="round">
                        {[60, 96, 132, 168].map((r) => (
                            <path key={r} d={`M${round(90 + r * 0.7)} ${round(-40 - r * 0.7)}A${r} ${r} 0 0 1 ${round(90 + r * 0.7)} ${round(-40 + r * 0.7)}`} />
                        ))}
                    </g>
                    <path className={spin} d={BURST} fill={ORANGE} transform="translate(-160 -150) scale(.3)" />
                </Art>
            )
        case 'walls':
            // Chaar Diwaari means four walls
            return (
                <Art className={className}>
                    {[
                        [TEAL, 236, -7],
                        [TURQUOISE, 192, 5],
                        [CREAM, 148, -4],
                        [ORANGE, 108, 8],
                    ].map(([fill, half, turn]) => (
                        <path key={half} d={`M${-half} ${-half + 8}L${half - 6} ${-half}L${half} ${half - 10}L${-half + 9} ${half}Z`} fill={fill} transform={`rotate(${turn})`} />
                    ))}
                    <path d={DOTS} fill={INK} opacity=".55" transform="translate(150 -150) scale(.42)" />
                </Art>
            )
        case 'keys':
            return (
                <Art className={className}>
                    <path d={BLOT_EDGE} fill="#fffaf0" />
                    <path d={BLOT} fill={TURQUOISE} />
                    <path d={DOTS} fill={TEAL} transform="translate(40 -30) scale(.7)" />
                    <g transform="rotate(-14) translate(-262 60)">
                        <path d="M0 0H524V120H0Z" fill={CREAM} />
                        {Array.from({ length: 12 }, (_, i) => (
                            <path key={i} d={`M${i * 44 + 40} 0V120`} stroke={INK} strokeWidth="4" />
                        ))}
                        {[0, 1, 3, 4, 5, 7, 8, 10].map((i) => (
                            <path key={i} d={`M${i * 44 + 27} 0h26v72h-26z`} fill={INK} />
                        ))}
                    </g>
                </Art>
            )
        case 'sunset':
        default:
            return (
                <Art className={className}>
                    <path d={SCRAP_EDGE} fill="#fffaf0" transform="rotate(120)" />
                    <path d={SCRAP} fill={INK} transform="rotate(120)" />
                    <clipPath id="lineup-sunset">
                        <path d="M-200-200H200V10H-200ZM-200 24H200V52H-200ZM-200 70H200V92H-200ZM-200 114H200V130H-200ZM-200 154H200V164H-200Z" />
                    </clipPath>
                    <g clipPath="url(#lineup-sunset)">
                        <circle r="176" fill={ORANGE} />
                        <path d="M-176 0A176 176 0 0 0 176 0Z" fill={MAGENTA} />
                    </g>
                </Art>
            )
    }
}

const HEADS = {
    curls: (
        <>
            <ellipse cx="200" cy="172" rx="57" ry="76" />
            {[
                [200, 82, 46],
                [154, 92, 42],
                [246, 90, 43],
                [122, 124, 38],
                [280, 122, 39],
                [110, 164, 33],
                [291, 162, 34],
                [122, 200, 27],
                [280, 200, 28],
                [176, 62, 30],
                [228, 60, 31],
            ].map(([cx, cy, r]) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
        </>
    ),
    brim: (
        <>
            <ellipse cx="200" cy="176" rx="54" ry="74" />
            <path d="M150 130C128 190 138 250 104 320C140 344 170 318 178 280H222C230 318 262 344 298 318C262 250 272 190 250 130Z" />
            <g transform="rotate(-7 200 130)">
                <path d="M62 138C120 118 280 118 338 138C342 150 300 164 200 164C100 164 58 150 62 138Z" />
                <path d="M138 134C134 82 144 50 170 46C186 44 192 54 202 54C212 54 220 42 236 48C260 56 266 88 262 134Z" />
            </g>
        </>
    ),
    headphones: (
        <>
            <path d="M144 172C138 104 160 78 202 76C246 78 264 106 256 172C254 220 230 252 200 252C170 252 148 220 144 172Z" />
            <path d="M142 124C146 74 178 52 214 60C250 58 266 92 260 128C236 104 176 108 142 124Z" />
            <path d="M124 176C112 20 288 20 276 176L262 176C268 46 132 46 138 176Z" />
            <rect x="106" y="138" width="42" height="78" rx="18" />
            <rect x="252" y="138" width="42" height="78" rx="18" />
        </>
    ),
}

const BODIES = {
    curls: 'M166 222V276C152 304 84 308 52 346C22 384 10 470 0 560H400C390 470 378 384 348 346C316 308 248 304 234 276V222Z',
    brim: 'M170 224V280C156 306 98 314 70 350C40 392 30 480 22 560H378C370 480 360 392 330 350C302 314 244 306 230 280V224Z',
    headphones: 'M162 222V262L128 268L118 300C76 312 40 328 26 372C10 424 6 500 0 560H400C394 500 390 424 374 372C360 328 324 312 282 300L272 268L238 262V222Z',
}

// Scissor lines inside the figure: lapels, a mic, a jacket
const DETAILS = {
    curls: (
        <>
            <path d="M166 292L196 392L150 372L176 560M234 292L204 392L250 372L224 560" />
            <path d="M330 560L252 262" strokeWidth="9" />
            <path d="M256 280L236 214A19 19 0 0 1 272 203L272 276Z" fill="currentColor" stroke="none" />
        </>
    ),
    brim: <path d="M170 300C176 346 224 346 230 300M200 336V560M110 420C126 470 124 520 118 560M290 420C274 470 276 520 282 560" />,
    headphones: <path d="M128 270L200 350L272 270M200 350V560M88 400L150 416M312 400L250 416M127 156V198M273 156V198" />,
}

/** A nameless performer cut from dark paper, lit from one side. `rim` is the colour of the light. */
export function Silhouette({ kind = 'curls', rim = ORANGE, id, className }) {
    const shape = (
        <>
            {HEADS[kind]}
            <path d={BODIES[kind]} />
        </>
    )
    return (
        <svg className={className} viewBox="-10 0 420 560" aria-hidden="true" focusable="false">
            <defs>
                <pattern id={`${id}-dots`} width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
                    <circle cx="5.5" cy="5.5" r="2.7" fill={rim} />
                </pattern>
                <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="1" y2=".7">
                    <stop offset="0" stopColor="#fff" stopOpacity=".95" />
                    <stop offset=".5" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <mask id={`${id}-light`}>
                    <rect x="-10" width="420" height="560" fill={`url(#${id}-fade)`} />
                </mask>
                <mask id={`${id}-shape`}>
                    <g fill="#fff">{shape}</g>
                </mask>
            </defs>
            <g fill={CREAM} stroke={CREAM} strokeWidth="13" strokeLinejoin="round">
                {shape}
            </g>
            <g fill={rim}>{shape}</g>
            <g mask={`url(#${id}-shape)`}>
                <g fill="#0a0f1f" transform="translate(7 5)">
                    {shape}
                    <path d="M0 540H420V580H0Z" />
                </g>
                <g mask={`url(#${id}-light)`}>
                    <rect x="-10" width="420" height="560" fill={`url(#${id}-dots)`} />
                </g>
            </g>
            <g fill="none" stroke={rim} color={rim} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
                {DETAILS[kind]}
            </g>
        </svg>
    )
}

/** Hand-drawn extras: 'star' | 'note' | 'spark' | 'bolt' | 'vinyl'. Colour follows the text colour. */
export function Doodle({ kind, className }) {
    if (kind === 'vinyl') {
        return (
            <svg className={className} viewBox="-52 -52 104 104" aria-hidden="true" focusable="false">
                <Vinyl r={50} />
            </svg>
        )
    }
    const paths = {
        star: 'M50 6L61 37L95 38L68 58L79 92L50 72L20 93L31 59L5 38L39 37Z',
        note: 'M34 14L84 4V68C84 82 60 88 56 74C54 62 68 56 76 60V28L42 35V80C42 95 17 100 14 86C12 73 26 67 34 72Z',
        spark: 'M50 2C53 38 62 47 98 50C62 53 53 62 50 98C47 62 38 53 2 50C38 47 47 38 50 2Z',
        bolt: 'M58 2L18 56L46 54L36 98L82 38L52 41Z',
    }
    return (
        <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <path d={paths[kind]} fill="currentColor" />
        </svg>
    )
}

/** The paper sticker behind a year. */
export function Badge({ className }) {
    return (
        <svg className={className} viewBox="-52 -52 104 104" aria-hidden="true" focusable="false">
            <path d={BADGE} fill="currentColor" />
        </svg>
    )
}

/** Paper streamers that carry the eye from the tickets down to the stage. */
export function Streamers({ className }) {
    return (
        <svg className={className} viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M-20 40C240 -30 420 170 700 110S1180 -10 1460 90V116C1190 30 960 160 700 142S250 20 -20 76Z" fill={TEAL} />
            <path d="M-20 96C220 40 460 210 740 146S1210 50 1460 150V164C1210 74 1010 186 740 166S230 74 -20 118Z" fill={MAGENTA} />
            <path d="M-20 150C260 90 470 236 760 184S1230 120 1460 206V213C1230 136 1010 214 760 196S260 112 -20 164Z" fill={ORANGE} />
        </svg>
    )
}
