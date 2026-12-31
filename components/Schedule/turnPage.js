const DURATION = 1500
// About how high one strip is, in pixels
const STRIP = 62
const RAD = Math.PI / 180

/*
 * How the sheet moves, as [time from 0 to 1, value].
 * LIFT: the angle of the sheet at the rings. 180 is straight up, after that it falls down behind the calendar.
 * BEND: how much further the free end has turned. It leads while it is pulled up and trails while the sheet falls.
 * FOLD: where the bend is, 0 at the rings and 1 at the free end. It travels up through the sheet.
 */
const LIFT = [
    [0, 0],
    [0.2, 2],
    [0.42, 20],
    [0.62, 105],
    [0.78, 205],
    [1, 345],
]
const BEND = [
    [0, 0],
    [0.2, 62],
    [0.42, 150],
    [0.62, 105],
    [0.78, 5],
    [1, -30],
]
const FOLD = [
    [0, 0.95],
    [0.2, 0.8],
    [0.42, 0.5],
    [0.62, 0.3],
    [1, 0.25],
]

/** A smooth curve through the points, without a stop at each of them. */
const along = (points, t) => {
    const last = points.length - 1
    let i = 0
    while (i < last - 1 && t > points[i + 1][0]) i++
    const slope = (k) => {
        if (k === 0 || k === last) return 0
        const [before, after] = [points[k - 1], points[k + 1]]
        return (after[1] - before[1]) / (after[0] - before[0])
    }
    const [from, a] = points[i]
    const [to, b] = points[i + 1]
    const gap = to - from
    const x = (t - from) / gap
    return (
        a * (1 + 2 * x) * (1 - x) ** 2 +
        slope(i) * gap * x * (1 - x) ** 2 +
        b * x * x * (3 - 2 * x) +
        slope(i + 1) * gap * x * x * (x - 1)
    )
}

/** How dark a side is that looks away from the lamp, which hangs above and in front of the calendar. */
const shadeOf = (angle) => {
    const light = 0.45 * Math.sin(angle * RAD) + 0.89 * Math.cos(angle * RAD)
    return Math.min(0.62, Math.max(0, 0.62 * (1 - light / 0.89)))
}

const blend = (to, from, until) =>
    `linear-gradient(to ${to}, ${[from, until]
        .map((angle) => `rgba(42, 26, 12, ${shadeOf(angle).toFixed(3)})`)
        .join(', ')})`

/** A picture of the page as it is now: same markup, but nothing in it can be used or found by id. */
export const copyPage = (page) => {
    const copy = page.cloneNode(true)
    copy.removeAttribute('id')
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
    // Copies do not keep how far something was scrolled sideways
    const from = page.querySelectorAll('[data-still]')
    const scrolled = Array.from(from, (el) => el.scrollLeft)
    /** Puts one more copy in `parent`. */
    const putIn = (parent) => {
        const node = parent.appendChild(copy.cloneNode(true))
        node.querySelectorAll('[data-still]').forEach((el, i) => {
            if (scrolled[i]) el.scrollLeft = scrolled[i]
        })
        return node
    }
    return { putIn, height: page.offsetHeight }
}

const box = (className, parent) => {
    const el = document.createElement('div')
    el.className = className
    parent.appendChild(el)
    return el
}

/**
 * Turns a copied page over the rings, or brings it back over them when `back` is set. The sheet is cut into strips that
 * hang on each other, so it bends like paper, and each strip gets its own light. `height` is that of the page below.
 * Everything is drawn in `layer` and removed at the end. Returns a function that stops it.
 */
export function turnPage({ layer, leaf, under, back, height, styles }) {
    if (under) under.putIn(box(styles.flat, layer))
    const shadow = box(styles.shadow, layer)
    shadow.style.height = `${height}px`
    const stage = box(styles.stage, layer)

    // What is below the screen is not seen, so a long page on a phone does not become a huge sheet
    const seen =
        window.innerHeight - layer.parentNode.getBoundingClientRect().top
    const length = Math.min(leaf.height, Math.max(600, seen + 40))
    stage.style.perspective = `${Math.max(2400, length * 2.8)}px`
    const count = Math.min(22, Math.max(10, Math.round(length / STRIP)))
    const part = length / count

    let parent = stage
    const strips = Array.from({ length: count }, (_, i) => {
        const strip = box(styles.strip, parent)
        strip.style.height = `${part}px`
        strip.style.top = i ? '100%' : 0
        const front = box(styles.front, strip)
        leaf.putIn(front).style.marginTop = `${-i * part}px`
        const reverse = box(styles.back, strip)
        parent = strip
        return {
            strip,
            lit: box(styles.shade, front),
            unlit: box(styles.shade, reverse),
        }
    })

    const draw = (t) => {
        const lift = along(LIFT, t)
        const bend = along(BEND, t)
        const fold = along(FOLD, t)
        const weights = strips.map((_, i) =>
            i ? Math.exp(-(((i / (count - 1) - fold) / 0.3) ** 2)) : 0
        )
        const total = weights.reduce((sum, weight) => sum + weight, 0)
        const turns = weights.map((weight, i) =>
            i ? (bend * weight) / total : lift
        )
        let angle = 0
        strips.forEach(({ strip, lit, unlit }, i) => {
            angle += turns[i]
            strip.style.transform = `rotateX(${turns[i]}deg)`
            // The light changes within a strip too, so the bend looks round. The other side is upside down.
            const upper = angle - (i ? turns[i] / 2 : 0)
            const lower = angle + (turns[i + 1] || 0) / 2
            lit.style.background = blend('bottom', upper, lower)
            unlit.style.background = blend('top', upper + 180, lower + 180)
        })
        // Past the top it is behind the calendar, and never longer than the page in front of it
        const behind = lift > 180
        stage.style.zIndex = behind ? -9 : 4
        stage.style.clipPath = behind
            ? `inset(-3000px -300px ${-height + 12}px)`
            : ''
        shadow.style.opacity = Math.max(0, 1 - t / 0.72)
    }

    let frame = 0
    let start = null
    const stop = () => {
        cancelAnimationFrame(frame)
        layer.replaceChildren()
    }
    const step = (now) => {
        start = start ?? now
        const t = Math.min(1, (now - start) / DURATION)
        if (t === 1) return stop()
        draw(back ? 1 - t : t)
        frame = requestAnimationFrame(step)
        return undefined
    }
    draw(back ? 1 : 0)
    frame = requestAnimationFrame(step)
    return stop
}

/**
 * Scrolls to `top` in steps. The scroll motion of the page measures again when the height changes, and that would stop
 * a smooth scroll of the browser half way. Anyone who scrolls themselves takes over. Returns a function that stops it.
 */
export function glideTo(top) {
    const from = window.scrollY
    const start = performance.now()
    let frame = 0
    const stop = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('wheel', stop)
        window.removeEventListener('touchstart', stop)
        window.removeEventListener('keydown', stop)
    }
    const step = (now) => {
        const part = Math.min(1, Math.max(0, (now - start) / 600))
        window.scrollTo({
            top: from + (top - from) * (1 - (1 - part) ** 3),
            behavior: 'instant',
        })
        if (part < 1) frame = requestAnimationFrame(step)
        else stop()
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
    frame = requestAnimationFrame(step)
    return stop
}
