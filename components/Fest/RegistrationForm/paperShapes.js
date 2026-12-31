// A square sheet of paper that folds into the bird of the homepage.
// Every point has five places: flat sheet, two folds, opening bird, finished bird.

const SHEET = {
    L: [-100, 0], H1: [-70, -30], H: [-70, 0], H2: [-70, 30], LT: [-45, -55], P: [-30, -70], W0: [-15, -85], T: [0, -100], W1: [0, -35],
    W2: [50, -50], O: [-35, 0], C: [0, 0], M: [50, 0], B: [100, 0], R2: [70, 30], R: [50, 50], K: [30, 70], BL: [0, 100],
}

// The same points on public/home27/hero/layer-bird.webp
const BIRD = {
    L: [25, 213], H1: [69, 142], H: [122, 196], H2: [98, 197], LT: [290, 220], P: [338, 220], W0: [418, 118], T: [498, 24], W1: [353, 228],
    W2: [430, 262], O: [250, 295], C: [273, 302], M: [410, 296], B: [641, 208], R2: [437, 318], R: [453, 366], K: [390, 340], BL: [222, 379],
}

const placesOf = (name) => {
    const [x, y] = SHEET[name]
    const flat = [x * 1.12, y * 1.12]
    const triangle = [x * 1.2, -Math.abs(y) * 1.2 + 58]
    let [u, w] = [x, -Math.abs(y)]
    if (u < 0 && -u > -w) [u, w] = [w, u]
    else if (u > 0 && u > -w) [u, w] = [-w, -u]
    const diamond = [u * 1.45, w * 1.45 + 72]
    const bird = [(BIRD[name][0] - 333) / 2.62, (BIRD[name][1] - 205) / 2.62]
    const opening = [diamond[0] * 0.42 + bird[0] * 0.58, diamond[1] * 0.42 + bird[1] * 0.58]
    return [flat, triangle, diamond, opening, bird]
}

const PLACES = Object.fromEntries(Object.keys(SHEET).map((name) => [name, placesOf(name)]))

const RED = '#e8411a'
const DARK = '#c9260f'
const DEEP = '#8f1410'
const CREAM = '#fdebd3'
const SOFT = '#ffdcb0'
const GOLD = '#ffae12'
const HOT = '#f4511e'
const WARM = '#f25a26'

// The pieces between the folds, back to front, with a colour for each of the five places
const PIECES = [
    ['W1 W0 T W2', [HOT, RED, RED, DARK, '#d3220f']],
    ['P W0 W1', [HOT, RED, RED, CREAM, CREAM]],
    ['LT P W1 C O', ['#ee4a1a', HOT, HOT, CREAM, CREAM]],
    ['C W1 W2 M', [HOT, HOT, RED, DARK, DARK]],
    ['H1 LT O H', [WARM, RED, HOT, HOT, HOT]],
    ['L H1 H', [HOT, RED, RED, RED, RED]],
    ['M W2 B', [RED, RED, HOT, GOLD, '#ffbe2e']],
    ['H O BL H2', [HOT, CREAM, RED, RED, RED]],
    ['L H H2', [RED, CREAM, DARK, DEEP, DEEP]],
    ['O C BL', [WARM, SOFT, CREAM, CREAM, CREAM]],
    ['BL C M K', [HOT, CREAM, SOFT, DEEP, RED]],
    ['K R2 R', [RED, SOFT, DARK, DARK, DARK]],
    ['C M B R2 K', [WARM, CREAM, HOT, GOLD, GOLD]],
    ['BL C K', [HOT, CREAM, SOFT, DEEP, DEEP]],
].map(([points, colours]) => ({ points: points.split(' '), colours }))

export const BIRD_POSE = 4

export const ease = (t) => t * t * (3 - 2 * t)

const mix = (from, to, t) =>
    `#${[1, 3, 5]
        .map((i) => Math.round(parseInt(from.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0'))
        .join('')}`

/** The pieces of the paper at `pose` (0 is the flat sheet, 4 is the bird). `time` in seconds moves the wings. */
export function paperShapes(pose, time = 0) {
    const from = Math.min(BIRD_POSE - 1, Math.floor(pose))
    const t = ease(pose - from)
    const alive = Math.max(0, pose - 3)
    const beat = Math.sin(time * 3.1) * alive

    const spot = (name) => {
        const [a, b] = [PLACES[name][from], PLACES[name][from + 1]]
        let x = a[0] + (b[0] - a[0]) * t
        let y = a[1] + (b[1] - a[1]) * t
        if (name === 'T') {
            x += beat * 10
            y += beat * 15 + alive * 6
        } else if (name === 'W0') {
            x += beat * 5
            y += beat * 7
        } else if (name === 'B') {
            x -= Math.abs(beat) * 4
            y += beat * 20
        } else if (name === 'L') {
            y += Math.sin(time * 1.5) * alive * 2
        }
        return `${x.toFixed(1)},${y.toFixed(1)}`
    }

    // A fold shows the other side of the paper half way through
    const shade = from < 2 ? (t < 0.5 ? 0 : 1) : t
    return PIECES.map((piece) => ({
        points: piece.points.map(spot).join(' '),
        colour: mix(piece.colours[from], piece.colours[from + 1], shade),
    }))
}
