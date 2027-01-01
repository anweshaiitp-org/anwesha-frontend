import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { NAVBAR, STRIPS, lookOf } from './looks'
import { clamp, hash } from './noise'
import { createParticles } from './particles'

// Where the five subcoords stand: [place across, face height, layer]
const WIDE = [
    [0.155, 0.255, 3],
    [0.34, 0.265, 1],
    [0.505, 0.25, 4],
    [0.675, 0.215, 2],
    [0.855, 0.25, 3],
]
// The same on a tall screen, with how far up
const TALL = [
    [0.2, 0.3, 4, 0],
    [0.26, 0.28, 1, 0.5],
    [0.76, 0.31, 5, 0],
    [0.72, 0.25, 2, 0.5],
    [0.5, 0.28, 3, 0.2],
]
// Gold stars: [across, down, size]
const STARS = [
    [0.07, 0.42, 74],
    [0.245, 0.33, 92],
    [0.43, 0.52, 66],
    [0.585, 0.34, 58],
    [0.775, 0.37, 96],
    [0.945, 0.45, 70],
    [0.1, 0.8, 88],
    [0.315, 0.87, 70],
    [0.6, 0.86, 84],
    [0.76, 0.74, 56],
    [0.93, 0.84, 92],
]

/** Places a portrait standing on the bottom edge, with its face at `x` and `faceHeight` tall. */
function standing({ photo }, x, faceHeight, H) {
    const h = faceHeight / photo.face[2]
    const w = h * photo.aspect
    return { photo, image: photo.image, x: x - photo.face[0] * w, y: H - h, w, h }
}

/** Places a portrait with the middle of its face at x, y. */
function centred(person, x, y, faceHeight, H) {
    const box = standing(person, x, faceHeight, H)
    box.y = y - person.photo.face[1] * box.h
    return box
}

function loadImage(src) {
    return new Promise((resolve) => {
        const image = new Image()
        image.crossOrigin = 'anonymous'
        image.onload = () => resolve(image)
        image.onerror = () => resolve(null)
        image.src = src
    })
}

/** Runs the page's scroll show inside `root`. Returns a function that stops it. */
export function startShow(root, people) {
    gsap.registerPlugin(ScrollTrigger)
    let stopped = false
    let stop = () => {}
    const font = document.fonts?.load('20px Anton').catch(() => {})
    // A slow font should not hold the page back
    const fontOrLate = Promise.race([
        font,
        new Promise((done) => setTimeout(done, 2500)),
    ])
    const photos = people.coords.map(async ({ photo }) => ({
        photo: { ...photo, image: await loadImage(photo.src) },
    }))
    Promise.all([fontOrLate, ...photos]).then(([, ...coords]) => {
        if (!stopped) stop = run(root, coords, people.subcoords)
    })
    return () => {
        stopped = true
        stop()
    }
}

function run(root, coords, subcoords) {
    const one = (name) => root.querySelector(`[data-${name}]`)
    const all = (name) => [...root.querySelectorAll(`[data-${name}]`)]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const coordsEl = one('coords')
    const subsEl = one('subcoords')
    const listEl = one('everyone')
    const switchEl = one('switch')
    const stage = coordsEl.querySelector('[data-stage]')
    const paper = subsEl.querySelector('[data-stage]')
    const canvas = one('canvas')
    const words = all('word')
    const letters = words.map((word) => [...word.querySelectorAll('b')])
    const intro = one('intro')
    const typed = [...intro.querySelectorAll('[data-key]')]
    const hint = one('hint')
    const captions = all('caption')
    const board = one('board')
    const cutouts = all('cutout')
    const strips = cutouts.map((cutout) => [...cutout.children])
    const titleEl = one('title')
    const tiles = [...titleEl.children]
    const labels = all('label')
    const [codeA, codeB] = all('code')
    const edges = all('edge')

    let W = 1
    let H = 1
    const small = () => W < 901
    const tall = () => W < H * 0.95
    const scrub = calm ? true : 0.7

    const undo = []
    const listen = (target, type, handler) => {
        target.addEventListener(type, handler)
        undo.push(() => target.removeEventListener(type, handler))
    }

    /* ---------- Coords ---------- */

    const particles = createParticles(canvas, { small: window.innerWidth < 901 })
    // Scene 0 is loose particles, 1 the group, then each coord, and loose particles again
    const show = { scene: 1, intro: 0 }
    const pointer = { x: -999, y: -999, strength: 0 }
    const aim = { x: -999, y: -999, strength: 0 }

    const group = () => {
        if (coords.length === 4) {
            const [a, b, c, d] = coords
            if (tall()) {
                const M = Math.min(W, H * 0.6)
                const front = M * 0.34
                const back = M * 0.27
                const y = H - front * 1.98 - M * 0.44
                return [
                    centred(c, W * 0.27, y, back, H),
                    centred(d, W * 0.75, y, back, H),
                    standing(a, W * 0.27, front, H),
                    standing(b, W * 0.74, front, H),
                ]
            }
            const k = Math.min(1, W / (1.62 * H))
            const size = H * Math.sqrt(k)
            return [
                standing(c, W / 2 - 0.57 * H * k, 0.235 * size, H),
                standing(d, W / 2 + 0.6 * H * k, 0.235 * size, H),
                standing(a, W / 2 - 0.2 * H * k, 0.295 * size, H),
                standing(b, W / 2 + 0.23 * H * k, 0.295 * size, H),
            ]
        }
        // Any other number: side by side, or in rows of two on a tall screen
        const perRow = tall() ? 2 : coords.length
        const rows = Math.ceil(coords.length / perRow)
        const face = Math.min((W / perRow) * 0.62, (H * 0.3) / Math.sqrt(rows))
        return coords
            .map((person, i) => {
                const across = ((i % perRow) + 0.5) / perRow
                const box = standing(person, W * across, face, H)
                box.y -= Math.floor(i / perRow) * face * 1.3
                return box
            })
            .reverse()
    }

    const alone = (person, i) => {
        if (small()) {
            const face = Math.min(W * 0.44, H * 0.25)
            return centred(person, W * 0.5, H * 0.43, face, H)
        }
        const box = standing(person, W * (i % 2 ? 0.44 : 0.56), H * 0.335, H)
        // Long pictures would lose the top of the head
        box.y = Math.max(box.y, H * 0.285 - person.photo.face[1] * box.h)
        return box
    }

    const fitWords = () =>
        words.forEach((word, i) => {
            word.style.transform = 'none'
            const width = word.offsetWidth
            const height = word.offsetHeight
            const across = (W * (small() ? 0.94 : 0.95)) / width
            // On short screens the word leaves room for the name below it
            const wanted = small()
                ? H * (i ? 0.34 : 0.3)
                : Math.min(H * (i ? 0.62 : 0.66), H - 270)
            const down = clamp(
                wanted / height,
                across * 0.72,
                across * (small() ? 3 : 1.7)
            )
            const left = (-width * across) / 2
            const top = H * (small() ? 0.1 : 0.085)
            word.style.transform = `translate(${left}px,${top}px) scale(${across},${down})`
        })

    listen(stage, 'pointermove', (event) => {
        const box = stage.getBoundingClientRect()
        aim.x = event.clientX - box.left
        aim.y = event.clientY - box.top
        aim.strength = calm ? 0 : 1
        if (pointer.x < -900) {
            pointer.x = aim.x
            pointer.y = aim.y
        }
    })
    const letGo = () => {
        aim.strength = 0
    }
    listen(stage, 'pointerleave', letGo)
    listen(stage, 'pointercancel', letGo)
    listen(stage, 'pointerup', (event) => event.pointerType !== 'mouse' && letGo())

    const drawCoords = (time) => {
        // The sheet of paper hides the stage long before it scrolls away
        if (subsEl.getBoundingClientRect().top < 0) return
        pointer.x += (aim.x - pointer.x) * 0.16
        pointer.y += (aim.y - pointer.y) * 0.16
        pointer.strength += (aim.strength - pointer.strength) * 0.08
        const at = show.intro < 1 ? show.intro : Math.max(1, show.scene)
        particles.draw(calm ? Math.round(at) : at, calm ? 0 : time, pointer)
    }

    let coordsLine
    const buildCoords = () => {
        coordsLine?.scrollTrigger.kill()
        coordsLine?.kill()
        gsap.set(letters.slice(1).flat(), { yPercent: 104 })
        gsap.set(captions, { autoAlpha: 0 })
        gsap.set(stage, { backgroundColor: lookOf(0).ground })
        const line = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
                trigger: coordsEl,
                start: `top ${NAVBAR}px`,
                end: 'bottom bottom',
                scrub,
            },
        })
        line.to({}, { duration: 0.35 }).fromTo(
            show,
            { scene: 1 },
            { scene: 1, duration: 0.01, immediateRender: false }
        )
        coords.forEach((_, i) => {
            const t = line.duration()
            line.to(show, { scene: i + 2, duration: 1.25 }, t)
                .fromTo(
                    letters[i],
                    { yPercent: 0 },
                    {
                        yPercent: -104,
                        duration: 0.5,
                        stagger: 0.035,
                        ease: 'power2.in',
                        immediateRender: false,
                    },
                    t
                )
                .to(
                    stage,
                    { backgroundColor: lookOf(i + 1).ground, duration: 0.3 },
                    t + 0.48
                )
                .to(
                    letters[i + 1],
                    { yPercent: 0, duration: 0.55, stagger: 0.04, ease: 'power3.out' },
                    t + 0.62
                )
                .fromTo(
                    i ? captions[i - 1] : intro,
                    { autoAlpha: 1, y: 0 },
                    { autoAlpha: 0, y: -30, duration: 0.25, immediateRender: false },
                    t
                )
                .fromTo(
                    captions[i],
                    { y: 40, autoAlpha: 0 },
                    { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' },
                    t + 1.02
                )
            if (!i) line.to(hint, { autoAlpha: 0, duration: 0.1 }, t)
            line.addLabel(`c${i}`, t + 1.35).to({}, { duration: 0.75 }, t + 1.3)
        })
        const t = line.duration() + 0.1
        line.to(show, { scene: coords.length + 2, duration: 1.1 }, t).to(
            captions[captions.length - 1],
            { autoAlpha: 0, duration: 0.25 },
            t
        )
        coordsLine = line
    }

    /* ---------- Subcoords ---------- */

    let boxes = []
    const placeSubcoord = (person, i) => {
        const count = subcoords.length
        if (tall()) {
            const M = Math.min(W, H * 0.6)
            const rows = Math.ceil(count / 2)
            const [x, face, layer, up] =
                count === 5
                    ? TALL[i]
                    : [
                          i % 2 ? 0.74 : 0.27,
                          0.52 / rows + 0.04,
                          count - i,
                          Math.floor(i / 2) * (0.9 / rows),
                      ]
            const box = standing(person, W * x, M * face, H)
            return { ...box, y: box.y - M * up, layer }
        }
        const k = Math.sqrt(Math.min(1, W / (1.55 * H)))
        const [x, face, layer] =
            count === 5
                ? WIDE[i]
                : [(i + 0.5) / count, Math.min(0.26, 1.25 / count), i % 2 ? 1 : 3]
        return { ...standing(person, W * x, H * face * k, H), layer }
    }

    const layoutSubcoords = () => {
        boxes = subcoords.map((person, i) => {
            const box = placeSubcoord(person, i)
            // Strips of whole pixels, or thin lines show between them
            const w = Math.max(1, Math.round(box.w / STRIPS)) * STRIPS
            const h = (w * box.h) / box.w
            return {
                ...box,
                x: Math.round(box.x + (box.w - w) / 2),
                y: Math.round(box.y + box.h - h) + 1,
                w,
                h,
            }
        })
        cutouts.forEach((cutout, i) => {
            const { x, y, w, h, layer } = boxes[i]
            Object.assign(cutout.style, {
                left: `${x}px`,
                top: `${y}px`,
                width: `${w}px`,
                height: `${h}px`,
                zIndex: layer,
            })
            const width = w / STRIPS
            strips[i].forEach((strip, k) =>
                Object.assign(strip.style, {
                    left: `${k * width}px`,
                    width: `${width + (k < STRIPS - 1 ? 1 : 0)}px`,
                    backgroundSize: `${w}px ${h}px`,
                    backgroundPosition: `${-k * width}px 0`,
                })
            )
        })
        const size = Math.min((W * 0.94) / tiles.length / 0.78, H * 0.235)
        tiles.forEach((tile) =>
            Object.assign(tile.style, {
                fontSize: `${size * 0.86}px`,
                width: `${size * 0.74}px`,
                height: `${size * 1.06}px`,
                margin: `0 ${size * 0.012}px`,
            })
        )
        titleEl.style.top = `${H * (tall() ? 0.13 : 0.095)}px`
    }

    /** Where the board goes to bring one face to the free side of the screen. */
    const closeUp = (i) => {
        const { photo, x, y, w, h } = boxes[i]
        const faceX = x + photo.face[0] * w
        const faceY = y + photo.face[1] * h
        const wanted = small() ? Math.min(W * 0.5, H * 0.27) : H * 0.38
        const toX = small() ? W * 0.5 : W * (i % 2 ? 0.32 : 0.68)
        const toY = H * (small() ? 0.36 : 0.43)
        let scale = wanted / (photo.face[2] * h)
        // The cut lower edge must not show above the bottom of the screen
        if (!small()) scale = Math.max(scale, (H - toY) / ((1 - photo.face[1]) * h))
        return { x: toX - faceX * scale, y: toY - faceY * scale, scale }
    }

    const sky = { turn: 0, in: 0, spread: 0 }
    const mouse = { x: -999, y: -999, across: 0 }
    const stars = all('star').map((el, i) => {
        const [u, v, size] = STARS[i % STARS.length]
        el.style.width = `${size}px`
        el.style.height = `${size}px`
        const angle = hash(i, 3, 3) * 360
        return { el, u, v, size, angle, spin: 0, x: 0, y: 0, vx: 0, vy: 0 }
    })
    const mouseGone = () => Object.assign(mouse, { x: -999, y: -999, across: 0 })
    listen(paper, 'pointermove', (event) => {
        const box = paper.getBoundingClientRect()
        mouse.x = event.clientX - box.left
        mouse.y = event.clientY - box.top
        mouse.across = mouse.x / W - 0.5
    })
    listen(paper, 'pointerleave', mouseGone)
    listen(paper, 'pointerup', (event) => event.pointerType !== 'mouse' && mouseGone())

    const sways = [
        [gsap.quickTo(codeA, 'x', { duration: 1 }), -26],
        [gsap.quickTo(codeB, 'x', { duration: 1.3 }), -40],
        [gsap.quickTo(titleEl, 'x', { duration: 0.9 }), -34],
    ]
    let lastTurn = 0
    const drawStars = (time) => {
        const { top, bottom } = subsEl.getBoundingClientRect()
        if (top > H + 200 || bottom < 0) return
        const turned = sky.turn - lastTurn
        lastTurn = sky.turn
        const scale = small() ? 0.6 : 1
        if (!calm) sways.forEach(([move, by]) => move(mouse.across * by))

        const boardX = gsap.getProperty(board, 'x')
        const boardY = gsap.getProperty(board, 'y')
        const boardScale = gsap.getProperty(board, 'scaleX')
        const faces = boxes.map(({ photo, x, y, w, h }) => ({
            x: boardX + (x + photo.face[0] * w) * boardScale,
            y: boardY + (y + photo.face[1] * h) * boardScale,
            r: photo.face[2] * h * boardScale * 0.66,
        }))
        stars.forEach((star, i) => {
            const way = i % 2 ? 1 : -1
            const a = sky.turn * (0.5 + 0.3 * hash(i, 1, 1)) + i
            const homeX = star.u * W + Math.sin(a) * W * 0.07 * sky.spread
            const homeY =
                star.v * H +
                Math.cos(a * 0.9) * H * 0.12 * sky.spread +
                (calm ? 0 : Math.sin(time * 0.8 + i) * 5) +
                (1 - sky.in) * H * (1.1 + hash(i, 5, 5))
            let pushX = (homeX - star.x) * 0.045
            let pushY = (homeY - star.y) * 0.045
            // Away from the pointer
            const dx = star.x - mouse.x
            const dy = star.y - mouse.y
            const d = Math.hypot(dx, dy) + 1
            const reach = star.size * scale * 0.5 + 90
            if (d < reach && !calm) {
                const force = (1 - d / reach) * 9
                pushX += (dx / d) * force
                pushY += (dy / d) * force
                star.spin += force * 0.5 * way
            }
            // And never over a face
            faces.forEach((face) => {
                const fx = star.x - face.x
                const fy = star.y - face.y
                const far = Math.hypot(fx, fy) + 1
                const inside = face.r + star.size * scale * 0.45 - far
                if (inside > 0) {
                    pushX += (fx / far) * inside * 0.16
                    pushY += (fy / far) * inside * 0.16
                }
            })
            star.vx = (star.vx + pushX) * 0.82
            star.vy = (star.vy + pushY) * 0.82
            star.x += star.vx
            star.y += star.vy
            star.spin = star.spin * 0.95 + turned * 6 * way
            star.angle += star.spin + (calm ? 0 : 0.06)
            const left = (star.x - star.size / 2).toFixed(1)
            const up = (star.y - star.size / 2).toFixed(1)
            star.el.style.transform = `translate(${left}px,${up}px) rotate(${star.angle.toFixed(1)}deg) scale(${scale})`
        })
    }

    // How far a strip is pulled out, every other one the opposite way
    const pulled = (k) => (k % 2 ? -1 : 1) * (190 + hash(k, 2, 2) * 30)
    const weave = (i, each) => ({ each, from: i % 2 ? 'end' : 'start' })
    const settled = (seed) => ({
        y: (i) => (hash(i, seed, 4) - 0.5) * H * 0.035,
        rotation: (i) => (hash(i, seed + 1, 4) - 0.5) * 13,
    })

    let subsLine
    const buildSubcoords = () => {
        subsLine?.scrollTrigger.kill()
        subsLine?.kill()
        gsap.set(labels, { autoAlpha: 0 })
        gsap.set(board, { x: 0, y: 0, scale: 1 })
        const line = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
                trigger: subsEl,
                start: 'top bottom',
                end: 'bottom bottom',
                scrub,
            },
        })

        // The torn sheet slides over the coords, the title drops, the portraits weave together
        line.fromTo(
            edges,
            { yPercent: (i) => [34, 22, 10, 0][i] },
            { yPercent: 0, duration: 1 },
            0
        )
            .fromTo(
                tiles,
                {
                    y: (i) => -H * (0.7 + 0.5 * hash(i, 1, 4)),
                    rotation: (i) => (hash(i, 2, 4) - 0.5) * 220,
                    rotationX: 70,
                },
                {
                    ...settled(3),
                    rotationX: 0,
                    duration: 0.55,
                    stagger: 0.045,
                    ease: 'back.out(1.5)',
                },
                0.72
            )
            .fromTo(sky, { in: 0 }, { in: 1, duration: 0.5, ease: 'power2.out' }, 0.75)
        strips.forEach((own, i) =>
            line.fromTo(
                own,
                { yPercent: (k) => pulled(k + i) },
                { yPercent: 0, duration: 0.7, stagger: weave(i, 0.018), ease: 'power3.out' },
                0.8 + [0.2, 0.05, 0.34, 0.12, 0.28][i % 5]
            )
        )
        line.addLabel('s', 2.3).to({}, { duration: 0.6 }, 2)

        // Then from one person to the next
        subcoords.forEach((_, i) => {
            const t = line.duration()
            const way = i % 2 ? 1 : -1
            line.to(board, { ...closeUp(i), duration: 0.9, ease: 'power2.inOut' }, t)
            if (i === 0) {
                line.to(
                    tiles,
                    {
                        y: -H * 0.75,
                        rotation: (k) => (k % 2 ? -40 : 40),
                        duration: 0.6,
                        stagger: 0.02,
                        ease: 'power2.in',
                    },
                    t
                ).to(sky, { spread: 1, duration: 0.8 }, t)
            } else {
                line.to(
                    strips[i],
                    { yPercent: 0, duration: 0.75, stagger: weave(i, 0.02), ease: 'power3.out' },
                    t + 0.3
                ).to(
                    labels[i - 1],
                    {
                        autoAlpha: 0,
                        x: -way * 120,
                        rotation: -way * 8,
                        duration: 0.3,
                        ease: 'power2.in',
                    },
                    t
                )
            }
            // First everyone else leaves, later only the one before
            strips.forEach((own, j) => {
                if (j === i || (i > 0 && j !== i - 1)) return
                line.to(
                    own,
                    {
                        yPercent: (k) => pulled(k + j),
                        duration: 0.6,
                        stagger: 0.014,
                        ease: 'power2.in',
                    },
                    t
                )
            })
            line.fromTo(
                labels[i],
                {
                    autoAlpha: 0,
                    x: way * 180,
                    rotation: way * 14,
                    yPercent: small() ? 0 : -50,
                },
                {
                    autoAlpha: 1,
                    x: 0,
                    rotation: way * 2,
                    duration: 0.45,
                    ease: 'back.out(1.4)',
                },
                t + 0.75
            )
                .addLabel(`s${i}`, t + 1.35)
                .to({}, { duration: 0.55 }, t + 1.25)
        })

        // And everyone together once more
        const t = line.duration()
        line.to(
            board,
            { x: 0, y: 0, scale: 1, duration: 1, ease: 'power2.inOut' },
            t
        ).to(labels[labels.length - 1], { autoAlpha: 0, x: -120, duration: 0.3 }, t)
        strips.slice(0, -1).forEach((own, j) =>
            line.to(
                own,
                { yPercent: 0, duration: 0.8, stagger: 0.018, ease: 'power3.out' },
                t + 0.35 + j * 0.06
            )
        )
        line.to(
            tiles,
            { ...settled(6), duration: 0.6, stagger: 0.03, ease: 'back.out(1.4)' },
            t + 0.55
        )
            .to(sky, { spread: 0, duration: 0.8 }, t + 0.3)
            .to({}, { duration: 0.4 })

        const duration = line.duration()
        line.fromTo(sky, { turn: 0 }, { turn: 16, duration }, 0)
            .fromTo(codeA, { y: 0 }, { y: -H * 0.5, duration }, 0)
            .fromTo(codeB, { y: -H * 0.5 }, { y: 0, duration }, 0)
        subsLine = line
    }

    cutouts.forEach((cutout, i) => {
        listen(cutout, 'pointerenter', () => {
            if (calm || subsLine.scrollTrigger.progress > 0.25) return
            gsap.to(strips[i], {
                x: (k) => (k - STRIPS / 2) * 1.2,
                y: (k) => (k % 2 ? -9 : 9),
                duration: 0.35,
                stagger: 0.008,
            })
        })
        listen(cutout, 'pointerleave', () =>
            gsap.to(strips[i], { x: 0, y: 0, duration: 0.5, ease: 'back.out(2)' })
        )
    })

    /* ---------- Moving about ---------- */

    const go = (to) => {
        const { scrollTrigger } = to[0] === 'c' ? coordsLine : subsLine
        window.scrollTo({
            top: to === 'c' ? 0 : scrollTrigger.labelToScroll(to),
            behavior: calm ? 'auto' : 'smooth',
        })
    }
    listen(root, 'click', (event) => {
        const button = event.target.closest('[data-go]')
        if (button) go(button.dataset.go)
    })
    // A face in the group photo leads to that coord
    listen(canvas, 'click', (event) => {
        if (Math.abs(show.scene - 1) > 0.02) return
        const area = canvas.getBoundingClientRect()
        const [nearest] = group()
            .map(({ photo, x, y, w, h }) => ({
                i: coords.findIndex((person) => person.photo === photo),
                far: Math.hypot(
                    event.clientX - area.left - (x + photo.face[0] * w),
                    event.clientY - area.top - (y + photo.face[1] * h)
                ),
            }))
            .sort((a, b) => a.far - b.far)
        go(`c${nearest.i}`)
    })

    let shown = ''
    const [toCoords, toSubcoords] = switchEl.children
    const updateSwitch = () => {
        const onPaper = subsEl.getBoundingClientRect().top < NAVBAR + 40
        const scene = clamp(Math.round(show.scene) - 1, 0, coords.length)
        const colour = onPaper ? '#0e163d' : lookOf(scene).ink
        if (colour + onPaper !== shown) {
            shown = colour + onPaper
            switchEl.style.color = colour
            toCoords.setAttribute('aria-current', String(!onPaper))
            toSubcoords.setAttribute('aria-current', String(onPaper))
        }
        const ending = listEl.getBoundingClientRect().top < H * 0.9
        switchEl.toggleAttribute('data-away', ending)
    }

    /* ---------- Start ---------- */

    const layout = () => {
        W = stage.clientWidth
        H = stage.clientHeight
        fitWords()
        const scenes = coords.map((person, i) => [alone(person, i)])
        particles.build([null, group(), ...scenes, null], W, H)
        layoutSubcoords()
        buildCoords()
        buildSubcoords()
        ScrollTrigger.refresh()
    }

    subcoords.forEach(({ photo }, i) =>
        cutouts[i].style.setProperty('--photo', `url("${photo.src}")`)
    )
    gsap.set(letters[0], { yPercent: 0 })
    gsap.set(intro, { autoAlpha: 1, y: 0 })
    layout()
    root.setAttribute('data-ready', '')

    // The opening text types itself like in a terminal: the block stands on the next letter
    const headingEnd = typed.findIndex((key) => key.dataset.key === 'end')
    const typeTo = (count) =>
        typed.forEach((key, i) => {
            key.toggleAttribute('data-typed', i < count)
            key.toggleAttribute('data-cursor', i === count)
        })
    const typing = { count: 0 }
    const typeOn = () => typeTo(Math.round(typing.count))

    const opening = []
    if (calm || window.scrollY > H) {
        show.intro = 1
        typeTo(typed.length - 1)
    } else {
        opening.push(
            gsap.to(show, { intro: 1, duration: 2.8, ease: 'power1.inOut' }),
            // Scrolling moves the letters by yPercent; y keeps the two from mixing
            gsap.from(letters[0], {
                y: (_, letter) => letter.offsetHeight * 1.04,
                duration: 1,
                stagger: 0.08,
                ease: 'power4.out',
                delay: 0.9,
            }),
            gsap
                .timeline({ delay: 1.1, defaults: { ease: 'none', onUpdate: typeOn } })
                .to(typing, { count: headingEnd, duration: headingEnd * 0.075 })
                .to(
                    typing,
                    {
                        count: typed.length - 1,
                        duration: (typed.length - 1 - headingEnd) * 0.045,
                    },
                    '+=0.35'
                )
                // Done: from now on the cursor blinks
                .set(intro, { attr: { 'data-done': '' } })
        )
        typeTo(0)
    }

    const tick = (time) => {
        drawCoords(time)
        drawStars(time)
        updateSwitch()
    }
    gsap.ticker.add(tick)

    let timer
    listen(window, 'resize', () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
            const change = Math.abs(stage.clientHeight - H)
            // A phone's address bar coming and going is not a new size
            const same = change === 0 || (small() && change < 130)
            if (stage.clientWidth !== W || !same) layout()
        }, 220)
    })

    return () => {
        clearTimeout(timer)
        gsap.ticker.remove(tick)
        opening.forEach((tween) => tween.kill())
        undo.forEach((off) => off())
        for (const line of [coordsLine, subsLine]) {
            line.scrollTrigger.kill()
            line.kill()
        }
        gsap.killTweensOf([codeA, codeB, titleEl, ...strips.flat()])
        particles.destroy()
        root.removeAttribute('data-ready')
    }
}
