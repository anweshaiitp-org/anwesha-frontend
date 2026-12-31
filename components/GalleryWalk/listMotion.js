import * as THREE from 'three'

/*
 * Draws the list's photos and headings in WebGL, exactly over the DOM elements they stand
 * for, so they can bend and split with the speed of the scroll. The DOM stays in place
 * underneath (transparent) for layout, clicks and screen readers.
 */
const BLEED = 0.25 // how far the canvas reaches past the viewport, as a share of its height
const HOLD_MS = 1200 // longest a row waits for its picture before the text goes ahead

const NOISE = /* glsl */ `
    float rand(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
    float cloud(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = smoothstep(0.0, 1.0, fract(p));
        float a = mix(rand(cell), rand(cell + vec2(1.0, 0.0)), f.x);
        float b = mix(rand(cell + vec2(0.0, 1.0)), rand(cell + vec2(1.0)), f.x);
        return mix(a, b, f.y);
    }
`

const IMAGE_VERTEX = /* glsl */ `
    uniform float uSpeed;
    varying vec2 vUv;
    void main() {
        vUv = uv;
        vec3 p = position;
        p.y += cos((uv.x - 0.5) * 3.14159) * uSpeed * 0.1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`

const IMAGE_FRAGMENT = /* glsl */ `
    uniform sampler2D uMap;
    uniform vec4 uCrop; // offset.xy, scale.xy of the picture inside its file
    uniform float uShow;
    uniform float uSpeed;
    uniform float uHover;
    uniform float uShift;
    uniform float uTime;
    varying vec2 vUv;
    ${NOISE}
    vec4 look(vec2 uv) { return texture2D(uMap, uCrop.xy + clamp(uv, 0.0, 1.0) * uCrop.zw); }
    void main() {
        // uncovered from the foot upwards behind a ragged, drifting edge
        float ragged = (cloud(vec2(vUv.x * 6.0, vUv.y * 3.0 - uTime * 0.4)) - 0.5) * 0.22;
        float mask = smoothstep(0.0, 0.1, uShow * 1.35 - 0.17 + ragged - vUv.y);
        if (mask <= 0.0) discard;
        float settle = 1.0 - pow(1.0 - uShow, 4.0);
        float zoom = mix(1.38, 1.08, settle) + uHover * 0.07;
        vec2 uv = (vUv - 0.5) / zoom + 0.5;
        uv.y += uShift * 0.03;
        vec2 split = vec2(0.0, uSpeed * 0.026 + uHover * 0.002);
        vec3 color = vec3(look(uv + split).r, look(uv).g, look(uv - split).b);
        gl_FragColor = vec4(color, mask);
    }
`

const TEXT_VERTEX = /* glsl */ `
    uniform float uSpeed;
    uniform float uHover;
    uniform vec2 uSize;
    varying vec2 vUv;
    void main() {
        vUv = uv;
        vec3 p = position;
        p.x += (p.y * uSize.y * uSpeed * 0.32 + uHover * 8.0) / uSize.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`

const TEXT_FRAGMENT = /* glsl */ `
    uniform sampler2D uMap;
    uniform vec3 uColor;
    uniform vec2 uSize;
    uniform float uShow;
    uniform float uSpeed;
    varying vec2 vUv;
    void main() {
        float rise = 1.0 - pow(1.0 - uShow, 4.0);
        vec2 uv = vUv + vec2(0.0, 1.0 - rise);
        if (uv.y > 1.0) discard;
        float split = uSpeed * 4.0 / uSize.x;
        vec3 ink = vec3(
            texture2D(uMap, uv + vec2(split, 0.0)).a,
            texture2D(uMap, uv).a,
            texture2D(uMap, uv - vec2(split, 0.0)).a
        );
        float a = max(ink.r, max(ink.g, ink.b));
        if (a <= 0.0) discard;
        gl_FragColor = vec4(uColor * ink / a, a * smoothstep(0.0, 0.3, uShow));
    }
`

/** Paints an element's words where the browser laid them out, so wrapping always matches. */
function paintText(item, canvas, dpr) {
    const { el, w, h, pad } = item
    const css = getComputedStyle(el)
    canvas.width = Math.ceil((w + 2 * pad) * dpr)
    canvas.height = Math.ceil((h + 2 * pad) * dpr)
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    if ('letterSpacing' in ctx && css.letterSpacing !== 'normal')
        ctx.letterSpacing = css.letterSpacing
    ctx.fillStyle = '#fff'
    ctx.textBaseline = 'alphabetic'
    const origin = el.getBoundingClientRect()
    const range = document.createRange()
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of node.data.matchAll(/\S+/g)) {
            range.setStart(node, match.index)
            range.setEnd(node, match.index + match[0].length)
            const box = range.getBoundingClientRect()
            const word =
                css.textTransform === 'uppercase'
                    ? match[0].toUpperCase()
                    : match[0]
            const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
                ctx.measureText(word)
            const baseline =
                box.top - origin.top + (box.height - up - down) / 2 + up
            ctx.fillText(word, pad + box.left - origin.left, pad + baseline)
        }
    }
}

export function createListMotion({ scroller, content, canvasClass }) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    // colours pass straight through, so they match the DOM's exactly
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    const dpr = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(dpr)
    renderer.setClearColor(0x000000, 0)
    const canvas = renderer.domElement
    canvas.className = canvasClass
    canvas.setAttribute('aria-hidden', 'true')
    content.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10)
    const sheet = new THREE.PlaneGeometry(1, 1, 24, 6)
    const loader = new THREE.TextureLoader()

    const items = [...content.querySelectorAll('[data-gl]')].map((el) => {
        const isImage = el.dataset.gl === 'image'
        const color = new THREE.Color()
        if (!isImage)
            color.setStyle(
                getComputedStyle(el).color,
                THREE.LinearSRGBColorSpace
            )
        const material = new THREE.ShaderMaterial({
            transparent: true,
            depthTest: false,
            depthWrite: false,
            vertexShader: isImage ? IMAGE_VERTEX : TEXT_VERTEX,
            fragmentShader: isImage ? IMAGE_FRAGMENT : TEXT_FRAGMENT,
            uniforms: {
                uMap: { value: null },
                uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
                uColor: { value: color },
                uSize: { value: new THREE.Vector2(1, 1) },
                uShow: { value: 0 },
                uSpeed: { value: 0 },
                uHover: { value: 0 },
                uShift: { value: 0 },
                uTime: { value: 0 },
            },
        })
        const mesh = new THREE.Mesh(sheet, material)
        mesh.frustumCulled = false
        mesh.visible = false
        scene.add(mesh)
        return {
            el,
            isImage,
            mesh,
            u: material.uniforms,
            row: el.closest('[data-reveal]'),
            hover: 0,
            pad: 0,
        }
    })
    const rows = new Map() // row element -> { start, image }
    for (const item of items) {
        const row = rows.get(item.row) || { start: null, image: null }
        if (item.isImage) row.image = item
        rows.set(item.row, row)
    }

    let dead = false
    let view = { w: 1, h: 1, bleed: 0 }
    let contentTop = 0

    function loadImage(item) {
        item.loading = true
        loader.load(
            item.el.dataset.src,
            (texture) => {
                if (dead) return texture.dispose()
                texture.colorSpace = THREE.NoColorSpace
                const { width, height } = texture.image
                const b = Number(item.el.dataset.border)
                item.u.uCrop.value.set(
                    b / width,
                    b / height,
                    1 - (2 * b) / width,
                    1 - (2 * b) / height
                )
                item.u.uMap.value = texture
                item.el.dataset.drawn = ''
            },
            undefined,
            () => delete item.el.dataset.drawn
        ) // failed: leave it to the <img>
    }

    function writeText(item) {
        const image = document.createElement('canvas')
        paintText(item, image, dpr)
        item.u.uMap.value?.dispose()
        const texture = new THREE.CanvasTexture(image)
        texture.generateMipmaps = false
        texture.minFilter = THREE.LinearFilter
        item.u.uMap.value = texture
    }

    function measure() {
        const box = scroller.getBoundingClientRect()
        const w = scroller.clientWidth
        const h = scroller.clientHeight
        const bleed = Math.round(h * BLEED)
        if (w !== view.w || h !== view.h) {
            view = { w, h, bleed }
            renderer.setSize(w, h + 2 * bleed)
            camera.right = w
            camera.bottom = -(h + 2 * bleed)
            camera.updateProjectionMatrix()
        }
        const originTop = box.top - scroller.scrollTop
        contentTop = content.getBoundingClientRect().top - originTop
        for (const item of items) {
            const r = item.el.getBoundingClientRect()
            item.left = r.left - box.left
            item.top = r.top - originTop
            item.w = r.width
            item.h = r.height
            if (!item.isImage) {
                item.pad = Math.ceil(
                    parseFloat(getComputedStyle(item.el).fontSize) * 0.3
                )
                writeText(item)
            }
        }
    }

    let hovered = null
    const onOver = (e) => {
        hovered =
            e.pointerType === 'mouse'
                ? e.target.closest('li[data-reveal]')
                : null
    }
    const onOut = () => {
        hovered = null
    }
    scroller.addEventListener('pointerover', onOver)
    scroller.addEventListener('pointerleave', onOut)

    let speed = 0
    let trail = []
    let frame = 0
    let last = 0
    let paused = false

    function draw(now) {
        frame = requestAnimationFrame(draw)
        const dt = Math.min((now - last) / 1000, 0.05)
        last = now
        const top = scroller.scrollTop
        canvas.style.transform = `translate3d(0, ${
            top - view.bleed - contentTop
        }px, 0)`

        // scroll speed over the last 100ms, in viewport-independent -1..1
        trail.push([now, top])
        while (trail.length > 2 && now - trail[0][0] > 100) trail.shift()
        const [t0, top0] = trail[0]
        const raw = clamp((top - top0) / Math.max(now - t0, 16) / 2.2)
        speed +=
            (raw - speed) *
            (1 - Math.exp(-(Math.abs(raw) > Math.abs(speed) ? 14 : 5) * dt))

        for (const item of items) {
            const y = item.top - top
            const near = y + item.h > -view.h && y < 2 * view.h
            if (near && item.isImage && !item.loading) loadImage(item)

            const row = rows.get(item.row)
            const due = Number(item.row.dataset.shown)
            if (row.start === null && due && now >= due) {
                if (!row.image || row.image.u.uMap.value || now - due > HOLD_MS)
                    row.start = now
            }
            const { mesh, u } = item
            mesh.visible =
                row.start !== null &&
                !!u.uMap.value &&
                y + item.h > -view.bleed &&
                y < view.h + view.bleed
            if (!mesh.visible) continue

            const w = item.w + 2 * item.pad
            const h = item.h + 2 * item.pad
            mesh.position.set(
                item.left + item.w / 2,
                -(y + view.bleed + item.h / 2),
                0
            )
            mesh.scale.set(w, h, 1)
            item.hover +=
                ((hovered === item.row ? 1 : 0) - item.hover) *
                (1 - Math.exp(-7 * dt))
            u.uSize.value.set(w, h)
            u.uShow.value = item.isImage
                ? Math.min(1, (now - row.start) / 1000)
                : Math.max(0, Math.min(1, (now - row.start - 120) / 750))
            u.uSpeed.value = speed
            u.uHover.value = item.hover
            u.uShift.value = clamp(((y + item.h / 2) / view.h - 0.5) * 2)
            u.uTime.value = now / 1000
        }
        renderer.render(scene, camera)
    }
    const clamp = (v) => Math.max(-1, Math.min(1, v))

    const run = () => {
        cancelAnimationFrame(frame)
        if (dead || paused || document.hidden || !ready) return
        last = performance.now()
        trail = []
        frame = requestAnimationFrame(draw)
    }

    let ready = false
    const resized = new ResizeObserver(() => ready && measure())
    const onLost = (e) => {
        // hand the page back to the plain DOM version
        e.preventDefault()
        cancelAnimationFrame(frame)
        undraw()
    }
    const undraw = () => items.forEach(({ el }) => delete el.dataset.drawn)
    canvas.addEventListener('webglcontextlost', onLost)
    document.addEventListener('visibilitychange', run)

    document.fonts.ready.then(() => {
        if (dead) return
        ready = true
        measure()
        resized.observe(scroller)
        resized.observe(content)
        const now = performance.now()
        for (const item of items) {
            const shown = Number(item.row.dataset.shown)
            const already = shown && now > shown
            // Rows the CSS has already revealed are taken over without playing twice,
            // and a photo keeps its <img> until its texture is in.
            if (already) rows.get(item.row).start = now - 5000
            if (!already || !item.isImage) item.el.dataset.drawn = ''
        }
        run()
    })

    return {
        setPaused(next) {
            paused = next
            run()
        },
        dispose() {
            dead = true
            cancelAnimationFrame(frame)
            resized.disconnect()
            document.removeEventListener('visibilitychange', run)
            scroller.removeEventListener('pointerover', onOver)
            scroller.removeEventListener('pointerleave', onOut)
            canvas.removeEventListener('webglcontextlost', onLost)
            undraw()
            for (const { mesh, u } of items) {
                u.uMap.value?.dispose()
                mesh.material.dispose()
            }
            sheet.dispose()
            renderer.dispose()
            renderer.forceContextLoss()
            canvas.remove()
        },
    }
}
