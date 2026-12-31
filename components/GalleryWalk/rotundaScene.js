import * as THREE from 'three'
import { cloudinaryUrl } from '../../lib/cloudinary'
import { innerSize, ratioOf, urlOf } from './photo'

/*
 * The walk: a ring-shaped corridor under the night sky. Pictures hang on both walls,
 * one place every STEP radians. Only SLOTS places exist at a time; as you walk, the ones
 * left behind are rehung ahead, so the ring never ends however few photos there are.
 */
const TAU = Math.PI * 2
const STEP = TAU / 30
const SLOTS = 17
const BEHIND = 4
const OUTER_R = 12
const INNER_R = 7.4
const WALK_R = 9.7
const WALL_H = 3.6
const EYE = 1.55
const HANG = 1.72 // height of a picture's centre
const LABEL = { w: 0.66, h: 0.27 }
const PLAQUE = { w: 1.3, h: 1.62 }
const INNER_ORDER = 5
const INTRO_KEY = 'anwesha-gallery-walked'

const mod = (n, m) => ((n % m) + m) % m
const clamp = THREE.MathUtils.clamp
/** The outer wall curves towards us; how far out a flat thing must hang so its edge isn't cut. */
const standOff = (halfWidth) => halfWidth ** 2 / (2 * OUTER_R) + 0.03
const smoothstep = THREE.MathUtils.smoothstep
const lerp = THREE.MathUtils.lerp
const easeOut = (t) => 1 - (1 - t) ** 3

/* ---------- things drawn on a 2D canvas ---------- */

function canvasTexture(w, h, draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d'), w, h)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return texture
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const lines = ['']
    for (const word of text.split(/\s+/)) {
        const last = lines[lines.length - 1]
        const next = last ? `${last} ${word}` : word
        if (last && ctx.measureText(next).width > maxWidth) lines.push(word)
        else lines[lines.length - 1] = next
    }
    if (lines.length > maxLines) {
        lines.length = maxLines
        lines[maxLines - 1] += '…'
    }
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight))
    return y + lines.length * lineHeight
}

const SERIF = '"Cormorant Garamond", Georgia, serif'

const drawLabel = (photo) =>
    canvasTexture(660, 270, (ctx, w, h) => {
        ctx.fillStyle = '#f4ead2'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#1b2036'
        ctx.textBaseline = 'top'
        ctx.font = `italic 600 62px ${SERIF}`
        wrapText(ctx, photo.title, 36, 28, w - 72, 62, 2)
        ctx.font = `600 32px ${SERIF}`
        ctx.fillStyle = '#7a5b22'
        ctx.fillText(photo.artist || photo.collection.title, 36, h - 60)
    })

const drawPlaque = (collection) =>
    canvasTexture(832, 1036, (ctx, w, h) => {
        const back = ctx.createLinearGradient(0, 0, w, h)
        back.addColorStop(0, '#16285a')
        back.addColorStop(1, '#0a1433')
        ctx.fillStyle = back
        ctx.fillRect(0, 0, w, h)
        ctx.textBaseline = 'top'
        ctx.fillStyle = '#ffffff'
        ctx.font = `600 124px ${SERIF}`
        const y = wrapText(ctx, collection.title, 88, 96, w - 176, 116, 4)
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.font = `500 46px ${SERIF}`
        wrapText(ctx, collection.description, 88, y + 36, w - 176, 56, 7)
    })

const drawGlow = () =>
    canvasTexture(256, 256, (ctx) => {
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
        g.addColorStop(0, 'rgba(255,255,255,1)')
        g.addColorStop(0.4, 'rgba(255,255,255,0.42)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 256, 256)
    })

/** Wall paint: a vertical wash with a skirting */
const drawWall = (top, middle, foot) =>
    canvasTexture(8, 512, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, top)
        g.addColorStop(0.45, middle)
        g.addColorStop(1, foot)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#050a1a'
        ctx.fillRect(0, h - 26, w, 26)
    })

/* ---------- the scene ---------- */

export function createRotunda({
    host,
    collections,
    calm,
    onShown,
    onLanded,
    onPlace,
    onFocus,
    onTip,
    onOpenPhoto,
    onOpenCollection,
    onLost,
}) {
    // Each collection is announced by a plaque, then its photos follow along the wall.
    const places = collections.flatMap((collection, index) => [
        { index, plaque: collection },
        ...collection.photos.map((photo) => ({
            index,
            photo: { ...photo, collection },
        })),
    ])
    const N = places.length
    const outerAt = (k) => places[mod(k, N)]
    // The inner wall hangs every other place, half a lap out of step with the outer one.
    const half = Math.floor(N / 2)
    const innerAt = (k) => {
        if (mod(k, 2)) return null
        const place = places[mod(k + half, N)]
        return place.photo ? place : places[mod(k + half + 1, N)]
    }

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const canvas = renderer.domElement
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#030914')
    scene.fog = new THREE.Fog('#071130', 7, 21)
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 80)

    const trash = [] // everything with a dispose()
    const keep = (thing) => (trash.push(thing), thing)

    const loader = new THREE.TextureLoader()
    const pictures = new Map()
    const pictureOf = (photo) => {
        let texture = pictures.get(photo.id)
        if (!texture) {
            const settle = () => (texture.userData.settled = true)
            texture = keep(loader.load(urlOf(photo), settle, undefined, settle))
            texture.colorSpace = THREE.SRGBColorSpace
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
            const { border = 0, width, height } = photo
            texture.repeat.set(
                1 - (2 * border) / width,
                1 - (2 * border) / height
            )
            texture.offset.set(border / width, border / height)
            pictures.set(photo.id, texture)
        }
        return texture
    }
    const cards = new Map() // labels and plaques, drawn once the font has loaded
    const cardOf = (key, draw) => {
        if (!cards.has(key)) cards.set(key, keep(draw()))
        return cards.get(key)
    }

    const basic = (options) =>
        keep(new THREE.MeshBasicMaterial({ toneMapped: false, ...options }))
    const glow = keep(drawGlow())
    const plane = keep(new THREE.PlaneGeometry(1, 1))
    const box = keep(new THREE.BoxGeometry(1, 1, 1))

    /* sky, floor, walls */
    const sky = keep(loader.load(cloudinaryUrl('anwesha/gallery/sky-bg.jpg')))
    sky.colorSpace = THREE.SRGBColorSpace
    sky.wrapS = THREE.MirroredRepeatWrapping
    sky.repeat.set(4, 1)
    scene.add(
        new THREE.Mesh(
            keep(new THREE.CylinderGeometry(40, 40, 46, 48, 1, true)),
            basic({ map: sky, side: THREE.BackSide, fog: false })
        )
    )
    scene.children[0].position.y = 16

    const floor = new THREE.Mesh(
        keep(new THREE.RingGeometry(INNER_R - 0.1, OUTER_R + 0.1, 160)),
        basic({ color: '#0b1430' })
    )
    floor.rotation.x = -Math.PI / 2
    const outerWall = new THREE.Mesh(
        keep(
            new THREE.CylinderGeometry(OUTER_R, OUTER_R, WALL_H, 160, 1, true)
        ),
        basic({
            map: keep(drawWall('#1d3166', '#22397a', '#101d45')),
            side: THREE.BackSide,
        })
    )
    const innerWall = new THREE.Mesh(
        keep(
            new THREE.CylinderGeometry(INNER_R, INNER_R, WALL_H, 160, 1, true)
        ),
        basic({
            map: keep(drawWall('#182a5a', '#1b2f68', '#0d183b')),
            transparent: true,
        })
    )
    outerWall.position.y = innerWall.position.y = WALL_H / 2
    scene.add(floor, outerWall, innerWall)

    /* the hanging places */
    const pickable = []
    function makeSlot(wall) {
        const isInner = wall === 'inner'
        const fades = [] // [material, full opacity]; the inner wall is see-through during the fly-in
        const material = (options, full = 1) => {
            const m = basic({ transparent: true, ...options })
            if (isInner) fades.push([m, full])
            return m
        }
        const lampOptions = {
            map: glow,
            color: '#ffcf87',
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        }
        const group = new THREE.Group()
        const lamp = new THREE.Mesh(
            plane,
            material({ ...lampOptions, opacity: 0.34 }, 0.34)
        )
        lamp.position.set(0, HANG + 0.12, 0.02)
        const pool = new THREE.Mesh(
            plane,
            material({ ...lampOptions, opacity: 0.2 }, 0.2)
        )
        pool.position.set(0, 0.02, 0.95)
        pool.rotation.x = -Math.PI / 2
        pool.scale.set(2.8, 2, 1)
        const frame = new THREE.Mesh(box, material({ color: '#0a1230' }))
        frame.position.set(0, HANG, 0.05)
        const art = new THREE.Mesh(plane, material({ color: '#ffffff' }))
        art.position.set(0, HANG, 0.09)
        const label = new THREE.Mesh(plane, material({ color: '#ffffff' }))
        label.scale.set(LABEL.w, LABEL.h, 1)
        group.add(lamp, pool, frame, art, label)
        // draw order: outer glows and pictures, then the fading inner wall, then what hangs on it
        const order = isInner ? INNER_ORDER + 1 : 0
        ;[lamp, pool, frame, art, label].forEach(
            (m, i) => (m.renderOrder = order + i)
        )
        art.userData = { wall, place: null }
        pickable.push(art)
        scene.add(group)
        return { group, lamp, frame, art, label, fades, isInner, k: null }
    }
    innerWall.renderOrder = INNER_ORDER
    const outerSlots = Array.from({ length: SLOTS }, () => makeSlot('outer'))
    const innerSlots = Array.from({ length: SLOTS }, () => makeSlot('inner'))

    const setMap = (mesh, texture) => {
        if (mesh.material.map === texture) return
        const first = !mesh.material.map
        mesh.material.map = texture
        if (first) mesh.material.needsUpdate = true
    }

    function hang(slot, k) {
        slot.k = k
        const place = slot.isInner ? innerAt(k) : outerAt(k)
        slot.group.visible = !!place
        slot.art.userData.place = place
        if (!place) return
        const angle = k * STEP + (slot.isInner ? 0.04 : 0)
        const r = slot.isInner ? INNER_R : OUTER_R
        slot.group.position.set(Math.sin(angle) * r, 0, Math.cos(angle) * r)
        slot.group.rotation.y = slot.isInner ? angle : angle + Math.PI

        let w = PLAQUE.w
        let h = PLAQUE.h
        if (place.photo) {
            const ratio = ratioOf(place.photo)
            h = Math.min(
                slot.isInner ? 1.35 : 1.6,
                (slot.isInner ? 1.75 : 2.02) / ratio
            )
            w = h * ratio
            setMap(slot.art, pictureOf(place.photo))
            setMap(
                slot.label,
                cardOf(place.photo.id, () => drawLabel(place.photo))
            )
            const z = slot.isInner ? 0.03 : standOff(w / 2)
            slot.label.position.set(
                -w / 2 + LABEL.w / 2,
                HANG - h / 2 - 0.12 - LABEL.h / 2,
                z
            )
        } else {
            setMap(
                slot.art,
                cardOf(place.plaque.slug, () => drawPlaque(place.plaque))
            )
        }
        slot.label.visible = !!place.photo
        slot.art.scale.set(w, h, 1)
        // the canvas's own thickness, seen only from the side
        slot.frame.scale.set(w, h, 0.07)
        slot.lamp.scale.set(w + 1.5, h + 1.7, 1)
        slot.lamp.position.z = slot.isInner ? 0.02 : standOff(w / 2 + 0.75)
    }

    let firstK = null
    function rehang(at) {
        const from = Math.floor(at / STEP) - BEHIND
        if (from === firstK) return
        firstK = from
        for (let k = from; k < from + SLOTS; k++) {
            const i = mod(k, SLOTS)
            if (outerSlots[i].k !== k) hang(outerSlots[i], k)
            if (innerSlots[i].k !== k) hang(innerSlots[i], k)
        }
    }

    /* ---------- walking ---------- */

    const START = -0.3
    const walk = { at: START, target: START }
    const head = { x: 0, y: 0, tx: 0, ty: 0 } // where the pointer turns your gaze
    let focus = null // the picture you have stepped up to
    let focusK = null
    let landed = false
    let intro = null

    let playIntro = !calm
    try {
        if (sessionStorage.getItem(INTRO_KEY)) playIntro = false
        sessionStorage.setItem(INTRO_KEY, '1')
    } catch {
        // no storage: just play it
    }

    const eye = new THREE.Vector3()
    const gaze = new THREE.Vector3()
    const wantEye = new THREE.Vector3()
    const wantGaze = new THREE.Vector3()
    const scratch = new THREE.Vector3()
    const normal = new THREE.Vector3()
    const polar = (v, angle, r, y) =>
        v.set(Math.sin(angle) * r, y, Math.cos(angle) * r)

    const setFocus = (mesh) => {
        if (focus === mesh) return
        focus = mesh
        const place = mesh?.userData.place
        focusK = place
            ? (mesh.userData.wall === 'inner' ? innerSlots : outerSlots).find(
                  (s) => s.art === mesh
              ).k
            : null
        onFocus(place ? { photo: place.photo, plaque: place.plaque } : null)
        if (place) {
            // carry on from here after stepping back
            walk.target = walk.at = nearest(walk.at, focusK * STEP - 0.24)
            report(place.index)
        }
    }
    const nearest = (from, to) => clamp(to, from - 0.9, from + 0.9)

    let reported = null
    function report(index) {
        if (index === reported) return
        reported = index
        onPlace(index)
    }

    function moveBy(amount) {
        setFocus(null)
        walk.target += amount
        if (intro) intro.rate = 4 // someone in a hurry: finish the fly-in quickly
    }

    /** Where to stand for a picture so it and its caption both fit on screen. */
    function standBefore(mesh) {
        const { width, height } = canvas.getBoundingClientRect()
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
        const { x: w, y: h } = mesh.scale
        const portrait = width < height
        const share = portrait ? 0.42 : 0.52
        let distance = Math.max(
            h / (2 * tan * share),
            w / (2 * tan * camera.aspect * (portrait ? 0.86 : 0.62))
        )
        const { photo } = mesh.userData.place
        // don't blow a small file up far past its own pixels
        if (photo)
            distance = Math.max(
                distance,
                (h * height) / (2 * tan * innerSize(photo).h * 1.5)
            )
        distance = Math.min(distance, 4)
        mesh.getWorldPosition(scratch)
        mesh.getWorldDirection(normal)
        const drop = distance * tan * (portrait ? 0.3 : 0.27)
        wantEye.copy(scratch).addScaledVector(normal, distance)
        wantEye.y -= drop
        wantGaze.copy(scratch)
        wantGaze.y -= drop
    }

    function visibleReady() {
        return [...pictures.values()].every((t) => t.userData.settled)
    }

    let shown = false
    let last = performance.now()
    const born = last

    function update(now) {
        const passed = Math.min((now - last) / 1000, 0.5)
        const dt = Math.min(passed, 0.05)
        last = now

        if (!shown) {
            rehang(walk.at)
            if (visibleReady() || now - born > 6000) {
                shown = true
                onShown()
                if (playIntro) intro = { t: 0, rate: 1 }
                else {
                    landed = true
                    onLanded()
                }
            }
        }
        if (intro) {
            // real time, so the fly-in is no longer on a slow device
            intro.t += (passed * intro.rate) / 4.6
            if (!landed && intro.t > 0.8) {
                landed = true
                onLanded()
            }
            if (intro.t >= 1) intro = null
        }

        const waiting = !shown && playIntro
        const flown = waiting ? 0 : intro ? easeOut(clamp(intro.t, 0, 1)) : 1

        if (!focus && !calm && landed && !dragging) walk.target += dt * 0.011
        walk.at +=
            (walk.target - walk.at) * (calm ? 1 : 1 - Math.exp(-4.2 * dt))
        head.x += (head.tx - head.x) * (1 - Math.exp(-4 * dt))
        head.y += (head.ty - head.y) * (1 - Math.exp(-4 * dt))

        const angle = walk.at - (1 - flown) * 4.4
        rehang(focus ? walk.at : angle)
        if (focus) standBefore(focus)
        else {
            const out = smoothstep(flown, 0, 0.75) // from the middle of the ring out to the corridor
            const bob = calm ? 0 : Math.sin(now * 0.0014) * 0.012
            polar(
                wantEye,
                angle,
                lerp(1.2, walkR, out),
                lerp(2.5, EYE, out) + bob
            )
            const ahead =
                angle + lerp(0.05, aheadBy, out) + (calm ? 0 : head.x * 0.16)
            polar(
                wantGaze,
                ahead,
                lerp(OUTER_R, gazeR, out),
                EYE + head.y * 0.18
            )
        }
        const snap = waiting || intro || !shown || calm
        const follow = snap ? 1 : 1 - Math.exp(-(focus ? 4.4 : 7) * dt)
        eye.lerp(wantEye, follow)
        gaze.lerp(wantGaze, follow)
        camera.position.copy(eye)
        camera.lookAt(gaze)

        // the inner wall only becomes solid once we are out in the corridor
        const solid = smoothstep(
            Math.hypot(eye.x, eye.z),
            INNER_R + 0.15,
            INNER_R + 1
        )
        innerWall.material.opacity = solid
        innerWall.visible = solid > 0
        for (const slot of innerSlots) {
            for (const [m, full] of slot.fades) m.opacity = full * solid
            if (slot.art.userData.place) slot.group.visible = solid > 0
        }

        if (!focus) report(outerAt(Math.round((angle + 0.26) / STEP)).index)
        if (!dragging && pointerInside) hover()
    }

    /* ---------- pointer, wheel, keys ---------- */

    const ray = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let pointerInside = false
    let dragging = null
    let tip = null

    function pick() {
        ray.setFromCamera(mouse, camera)
        const targets = pickable.filter(
            (m) => m.userData.place && m.parent.visible
        )
        const hit = ray.intersectObjects(
            [...targets, outerWall, ...(innerWall.visible ? [innerWall] : [])],
            false
        )[0]
        return hit?.object.userData.place ? hit.object : null
    }
    function hover() {
        const mesh = landed ? pick() : null
        const next = !mesh
            ? null
            : mesh !== focus
            ? 'look'
            : mesh.userData.place.photo
            ? 'photo'
            : 'plaque'
        if (next === tip) return
        tip = next
        canvas.style.cursor = next ? 'pointer' : ''
        onTip(next)
    }
    function aim(e) {
        const rect = canvas.getBoundingClientRect()
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        mouse.y = 1 - ((e.clientY - rect.top) / rect.height) * 2
    }
    function open(mesh) {
        const { photo, plaque } = mesh.userData.place
        if (photo) onOpenPhoto(photo)
        else onOpenCollection(plaque)
    }

    const PER_PX = 0.0021
    const onDown = (e) => {
        if (dragging || (e.pointerType === 'mouse' && e.button !== 0)) return
        dragging = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            moved: 0,
            speed: 0,
            time: e.timeStamp,
        }
        canvas.setPointerCapture(e.pointerId)
    }
    const onMove = (e) => {
        aim(e)
        pointerInside = e.pointerType === 'mouse'
        if (pointerInside) {
            head.tx = mouse.x
            head.ty = mouse.y
        }
        if (!dragging || dragging.id !== e.pointerId) return
        const dx = e.clientX - dragging.x
        const dy = e.clientY - dragging.y
        const d = Math.abs(dx) >= Math.abs(dy) ? dx : dy
        dragging.x = e.clientX
        dragging.y = e.clientY
        dragging.moved += Math.abs(d)
        dragging.speed = lerp(
            dragging.speed,
            d / Math.max(1, e.timeStamp - dragging.time),
            0.4
        )
        dragging.time = e.timeStamp
        if (dragging.moved > 6) {
            canvas.style.cursor = 'grabbing'
            moveBy(-d * PER_PX)
        }
    }
    const onUp = (e) => {
        if (!dragging || dragging.id !== e.pointerId) return
        const { moved, speed, time } = dragging
        dragging = null
        canvas.style.cursor = tip ? 'pointer' : ''
        if (e.type === 'pointercancel') return
        if (moved > 6) {
            if (e.timeStamp - time < 80)
                moveBy(-clamp(speed, -3, 3) * 220 * PER_PX)
            return
        }
        aim(e)
        if (!landed) return
        const mesh = pick()
        if (mesh && mesh === focus) open(mesh)
        else setFocus(mesh)
    }
    const onLeave = () => {
        pointerInside = false
        head.tx = head.ty = 0
        if (tip) {
            tip = null
            onTip(null)
        }
    }
    const onWheel = (e) => {
        e.preventDefault()
        const unit = e.deltaMode === 1 ? 16 : 1
        moveBy(clamp((e.deltaY + e.deltaX) * unit, -120, 120) * 0.0009)
    }
    const onKey = (e) => {
        if (paused || e.altKey || e.ctrlKey || e.metaKey) return
        const onControl =
            e.target instanceof Element &&
            e.target.closest('a, button, input, select, textarea')
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') moveBy(STEP)
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') moveBy(-STEP)
        else if (e.key === 'Escape') setFocus(null)
        else if (e.key === 'Enter' && !onControl && landed) {
            if (focus) open(focus)
            else {
                const k = Math.round((walk.at + 0.24) / STEP)
                setFocus(outerSlots[mod(k, SLOTS)].art)
            }
        } else return
        e.preventDefault()
    }

    /* ---------- running ---------- */

    let aheadBy = 0.34
    let gazeR = 10.3
    let walkR = WALK_R
    function resize() {
        const { clientWidth: w, clientHeight: h } = host
        if (!w || !h) return
        renderer.setSize(w, h)
        camera.aspect = w / h
        const portrait = camera.aspect < 0.9
        camera.fov = portrait ? 78 : 62
        // A narrow screen sees little to either side: stand back against the inner wall and
        // face the outer one, so the nearest picture on the right fits on screen whole.
        aheadBy = portrait ? 0.3 : 0.34
        gazeR = portrait ? 11.4 : 10.3
        walkR = portrait ? 8.5 : WALK_R
        camera.updateProjectionMatrix()
        if (paused) renderer.render(scene, camera)
    }

    let paused = false
    let frame = 0
    let dead = false
    const tick = (now) => {
        frame = requestAnimationFrame(tick)
        update(now)
        renderer.render(scene, camera)
    }
    const run = () => {
        cancelAnimationFrame(frame)
        frame = 0
        if (dead || paused || document.hidden || !fontReady) return
        last = performance.now()
        frame = requestAnimationFrame(tick)
    }
    const onContextLost = (e) => {
        e.preventDefault()
        if (!dead) onLost()
    }

    const sizeWatch = new ResizeObserver(resize)
    sizeWatch.observe(host)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('webglcontextlost', onContextLost)
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', run)
    resize()

    let fontReady = false
    const fonts = ['italic 600 62px', '600 62px', '500 46px'].map((f) =>
        document.fonts.load(`${f} "Cormorant Garamond"`)
    )
    const giveUp = new Promise((done) => setTimeout(done, 2500))
    Promise.race([Promise.allSettled(fonts), giveUp]).then(() => {
        fontReady = true
        run()
    })

    return {
        setPaused(next) {
            paused = next
            run()
        },
        /** Walk to the start of the next or previous collection. */
        jump(direction) {
            setFocus(null)
            const here = Math.round((walk.target + 0.26) / STEP)
            const current = outerAt(here).index
            let k = here
            if (direction > 0)
                while (outerAt(k).index === current && k < here + N) k++
            else {
                while (outerAt(k).index === current && k > here - N) k--
                const previous = outerAt(k).index
                while (outerAt(k - 1).index === previous && k > here - 2 * N)
                    k--
            }
            moveBy(k * STEP - 0.26 - walk.target)
        },
        /** Screen box of a photo if we are standing in front of it. */
        rectOf(id) {
            if (!focus || focus.userData.place?.photo?.id !== id) return null
            const box2 = canvas.getBoundingClientRect()
            const xs = []
            const ys = []
            for (const [x, y] of [
                [-0.5, -0.5],
                [0.5, 0.5],
            ]) {
                scratch
                    .set(x, y, 0)
                    .applyMatrix4(focus.matrixWorld)
                    .project(camera)
                xs.push(box2.left + ((scratch.x + 1) / 2) * box2.width)
                ys.push(box2.top + ((1 - scratch.y) / 2) * box2.height)
            }
            const left = Math.min(...xs)
            const top = Math.min(...ys)
            return {
                left,
                top,
                width: Math.max(...xs) - left,
                height: Math.max(...ys) - top,
            }
        },
        dispose() {
            dead = true
            cancelAnimationFrame(frame)
            sizeWatch.disconnect()
            window.removeEventListener('keydown', onKey)
            document.removeEventListener('visibilitychange', run)
            trash.forEach((thing) => thing.dispose())
            renderer.dispose()
            renderer.forceContextLoss()
            canvas.remove()
        },
    }
}
