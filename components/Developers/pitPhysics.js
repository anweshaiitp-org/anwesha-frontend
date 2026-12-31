/* Balls in a box: gravity, walls, bounces and spin. Distances in pixels, times in seconds. */

const GRAVITY = 2600
const BOUNCE = 0.52
const STEP = 1 / 180
const MAX_SPEED = 3200

const limit = (v, max) => Math.max(-max, Math.min(max, v))

export function createPit(count) {
    const balls = Array.from({ length: count }, () => ({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 0,
        held: null,
    }))
    const pit = { balls, width: 0, height: 0, r: 0 }
    let spare = 0

    pit.resize = (width, height) => {
        pit.width = width
        pit.height = height
        pit.r = limit(
            Math.sqrt((width * height * 0.36) / (count * Math.PI)),
            130
        )
        balls.forEach((b) => {
            b.x = Math.max(pit.r, Math.min(width - pit.r, b.x))
            b.y = Math.min(height - pit.r, b.y)
        })
    }

    /** Stack everyone above the box, ready to rain in. */
    pit.load = () => {
        balls.forEach((b, i) => {
            const across = ((i * 0.618) % 1) * (pit.width - pit.r * 2)
            b.x = pit.r + across
            b.y = -pit.r * (1.2 + i * 1.5)
            b.vx = (i % 2 ? -1 : 1) * 160
            b.vy = 0
            b.angle = (i % 2 ? -1 : 1) * 0.9
            b.spin = 0
        })
    }

    pit.toss = () => {
        balls.forEach((b) => {
            b.vy =
                -(0.55 + Math.random() * 0.45) *
                Math.sqrt(2 * GRAVITY * pit.height)
            b.vx = (Math.random() - 0.5) * 1800
            b.spin = (Math.random() - 0.5) * 22
        })
    }

    const move = (b) => {
        const { r, width, height } = pit
        if (b.held) {
            b.vx = limit((b.held.x - b.x) * 22, MAX_SPEED)
            b.vy = limit((b.held.y - b.y) * 22, MAX_SPEED)
        } else {
            b.vy += GRAVITY * STEP
            // Heads like to end the right way up
            b.spin += -Math.sin(b.angle / 2) * 60 * STEP
        }
        b.spin *= 1 - 2.4 * STEP
        b.x += b.vx * STEP
        b.y += b.vy * STEP
        b.angle += b.spin * STEP

        if (b.x < r || b.x > width - r) {
            b.x = b.x < r ? r : width - r
            b.vx *= -BOUNCE
            b.spin *= 0.8
        }
        if (b.y > height - r) {
            b.y = height - r
            // Too slow to bounce: rest
            b.vy = b.vy > 90 ? -b.vy * BOUNCE : 0
            const roll = b.vx / r
            b.spin += (roll - b.spin) * Math.min(6, Math.abs(roll) * 2) * STEP
            b.vx *= 1 - 1.4 * STEP
        }
    }

    const collide = (a, b) => {
        const dx = b.x - a.x
        const dy = b.y - a.y
        const gap = Math.hypot(dx, dy) || 0.01
        const overlap = pit.r * 2 - gap
        if (overlap <= 0) return
        const nx = dx / gap
        const ny = dy / gap
        // A held ball stays with the pointer and pushes the others
        const shareA = a.held ? 0 : b.held ? 1 : 0.5
        a.x -= nx * overlap * shareA
        a.y -= ny * overlap * shareA
        b.x += nx * overlap * (1 - shareA)
        b.y += ny * overlap * (1 - shareA)
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
        if (closing <= 0) return
        const push = closing * (closing > 90 ? 1 + BOUNCE : 1)
        a.vx -= nx * push * shareA
        a.vy -= ny * push * shareA
        b.vx += nx * push * (1 - shareA)
        b.vy += ny * push * (1 - shareA)
        // Leaning on each other only calms a pile; real knocks make heads spin
        if (closing < 90) {
            a.vx *= 0.995
            b.vx *= 0.995
            return
        }
        const rub = ((a.vx - b.vx) * -ny + (a.vy - b.vy) * nx) / pit.r
        a.spin += rub * 0.04
        b.spin += rub * 0.04
    }

    const keepInside = (b) => {
        b.x = Math.max(pit.r, Math.min(pit.width - pit.r, b.x))
        b.y = Math.min(pit.height - pit.r, b.y)
    }

    // Where everyone was half a second ago: a pile that has stopped moving is at rest
    let marks = []
    let sinceMark = 0
    let rested = false
    const mark = () => {
        rested =
            marks.length > 0 &&
            balls.every(
                (b, i) =>
                    !b.held &&
                    Math.hypot(b.x - marks[i].x, b.y - marks[i].y) < 1.5 &&
                    Math.abs(b.angle - marks[i].angle) < 0.04
            )
        marks = balls.map(({ x, y, angle }) => ({ x, y, angle }))
        sinceMark = 0
    }

    pit.wake = () => {
        rested = false
        marks = []
        sinceMark = 0
    }

    pit.advance = (seconds) => {
        spare += seconds
        while (spare >= STEP) {
            spare -= STEP
            balls.forEach(move)
            // Several passes, so that weight is carried down through the pile
            for (let pass = 0; pass < 4; pass++) {
                for (let i = 0; i < count; i++)
                    for (let j = i + 1; j < count; j++)
                        collide(balls[i], balls[j])
                balls.forEach(keepInside)
            }
            sinceMark += STEP
            if (sinceMark > 0.5) mark()
        }
    }

    pit.resting = () => rested

    return pit
}
