/**
 * Zero-dependency WebGL2 instanced phoenix made of small paper cranes.
 *
 * Structure matches the Anwesha '27 layered phoenix:
 *  - Sweeping arched feather ROWS across both wings (gold ridge -> orange -> pink -> purple -> teal tips)
 *  - Slender hourglass torso with glowing golden spine
 *  - Graceful S-curved neck, head, and colorful floating crest crown
 *  - Seven flowing tail plumes fanning downward into bright cyan/teal star "eye" rings
 *  - Sparse stray folded swans orbiting the dark space around the silhouette
 *
 * Interactions:
 *  - Spiral-in entrance on load and continuous gentle flapping
 *  - Form progress (0..1) opens wings from half-folded to full span, brightens colors,
 *    and sends a smooth expanding ring of light on each step forward
 *  - Silky smooth pointer repulsion: smoothed cursor + exponential damping gently parts
 *    nearby swans into a clean circular clearing with zero jitter or snap
 */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
}

function seeded(seed) {
    let s = seed >>> 0
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0
        return s / 4294967296
    }
}

// Color ramp: gold -> orange -> coral/pink -> violet/purple -> cyan/teal
const RAMP = [
    [0.0, [1.0, 0.94, 0.50]],   // luminous pale gold
    [0.18, [1.0, 0.72, 0.16]],  // bright sun gold
    [0.36, [1.0, 0.38, 0.18]],  // vibrant fiery orange / coral
    [0.54, [1.0, 0.14, 0.56]],  // vivid hot pink / magenta
    [0.76, [0.58, 0.22, 0.96]], // electric violet / purple
    [0.92, [0.24, 0.54, 1.0]],  // bright royal blue
    [1.0, [0.08, 0.90, 0.96]],  // luminous cyan / teal
]

function sampleRamp(t) {
    const u = clamp(t, 0, 1)
    for (let i = 0; i < RAMP.length - 1; i++) {
        const [t0, c0] = RAMP[i]
        const [t1, c1] = RAMP[i + 1]
        if (u >= t0 && u <= t1) {
            const f = (u - t0) / (t1 - t0)
            return [
                c0[0] + (c1[0] - c0[0]) * f,
                c0[1] + (c1[1] - c0[1]) * f,
                c0[2] + (c1[2] - c0[2]) * f,
            ]
        }
    }
    return RAMP[RAMP.length - 1][1]
}

/**
 * Generates instanced swan descriptors in normalized phoenix space:
 * x roughly [-1.1, 1.1], y roughly [-0.98, 0.92] (y up).
 */
function buildPhoenix(compact) {
    const rnd = seeded(20270206)
    const birds = []
    const rowScale = compact ? 0.65 : 1.0

    const pushBird = (x, y, z, size, angle, colT, kind, phase = rnd() * Math.PI * 2, extra = 0, exactColor = null) => {
        // kind: 0 = wing, 1 = body/neck/head/crest, 2 = tail, 3 = stray orbit
        const c = exactColor || sampleRamp(colT)
        const jit = exactColor ? 0.94 + rnd() * 0.12 : 0.90 + rnd() * 0.18
        birds.push({
            hx: x,
            hy: y,
            hz: z,
            // Birds fly outwards: those right of the middle face right
            size: x > 0 ? -size : size,
            angle,
            r: clamp(c[0] * jit, 0, 1),
            g: clamp(c[1] * jit, 0, 1),
            b: clamp(c[2] * jit, 0, 1),
            kind,
            phase,
            extra,
            // Spiral-in origin
            inAngle: Math.atan2(y, x) + (rnd() - 0.5) * 3.8 + (rnd() > 0.5 ? 2.2 : -2.2),
            inDist: 1.45 + rnd() * 1.25,
            inDelay: clamp(Math.hypot(x, y) * 0.38 + rnd() * 0.28, 0, 0.85),
            speed: 0.78 + rnd() * 0.45,
            // Smooth damped pointer repulsion state (no harsh velocity snap)
            ox: 0,
            oy: 0,
            dAng: 0,
        })
    }

    // 1. WINGS: crisp sweeping TRIANGULAR phoenix wings (rising top edge -> sharp outer tip -> diagonal lower curve)
    const numRows = compact ? 6 : 9
    for (const side of [-1, 1]) {
        for (let r = 0; r < numRows; r++) {
            const rf = r / (numRows - 1) // 0 = sharp top gold ridge, 1 = sweeping purple/cyan lower edge
            const rowCount = Math.round((28 - rf * 8) * rowScale)
            const tipX = 1.14 - rf * 0.06
            const tipY = 0.50 - rf * 0.14
            // Inner root starts at the upper shoulder for r=0 and steps smoothly down to the narrow waist for r=last
            const rootX = 0.08 + (1 - rf) * 0.02
            const rootY = 0.24 - rf * 0.44
            const rowZ = 0.10 - rf * 0.16

            for (let i = 0; i < rowCount; i++) {
                const u = i / Math.max(1, rowCount - 1) // 0 = inner shoulder/waist, 1 = sharp outer wingtip
                // Linear interpolation toward the sharp outer wingtip creates a bold TRIANGULAR wing!
                const x = side * (rootX + (tipX - rootX) * Math.pow(u, 0.94)) + (rnd() - 0.5) * 0.016
                // Upper edge arches gently up toward the tip; lower rows bow deeply down then sweep UP into the tip!
                const bow = (1 - rf * 0.35) * Math.sin(u * Math.PI) * (0.14 - rf * 0.08) - rf * Math.sin(u * Math.PI * 0.92) * 0.18
                const y = rootY + (tipY - rootY) * Math.pow(u, 0.88) + bow + (rnd() - 0.5) * 0.018

                // Angle pointing boldly upward-outward along the top ridge & sweeping smoothly down the fan
                const angle = side * (-0.18 - u * 0.36 + rf * 0.30) + (rnd() - 0.5) * 0.22

                // Exact reference gradient: warm gold shoulder & upper edge -> orange -> hot pink -> violet -> blue/cyan outer tip
                const colT = clamp(
                    rf * 0.54 + Math.pow(u, 1.18) * 0.52 + (rnd() - 0.5) * 0.06,
                    0.0,
                    1.0
                )
                // Larger lush birds at shoulder & leading edge, tapering cleanly toward outer pointed tip
                const size = (0.066 - rf * 0.011) * (1.0 - u * 0.24) * (0.92 + rnd() * 0.18)

                pushBird(x, y, rowZ + (rnd() - 0.5) * 0.04, size, angle, colT, 0, rnd() * Math.PI * 2, u)
            }
        }
    }

    // 2. GRACEFUL HOURGLASS TORSO (broad luminous golden chest -> narrow waist -> subtle tail join)
    const torsoRows = compact ? 13 : 19
    for (let r = 0; r < torsoRows; r++) {
        const v = r / (torsoRows - 1) // 0 = waist, 1 = broad upper chest
        const chestBulge = Math.exp(-Math.pow((v - 0.82) / 0.34, 2)) * 0.145
        const hipFlare = Math.exp(-Math.pow(v / 0.22, 2)) * 0.056
        const halfW = 0.038 + chestBulge + hipFlare
        const cols = Math.max(2, Math.round((2 + halfW * 30) * (compact ? 0.75 : 1.0)))
        const y = -0.32 + v * 0.62
        for (let c = 0; c < cols; c++) {
            const cf = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1
            const x = cf * halfW + (rnd() - 0.5) * 0.022
            const jy = (rnd() - 0.5) * 0.020
            const colT = clamp((1 - v) * 0.26 + Math.abs(cf) * 0.20 + (rnd() - 0.5) * 0.06, 0, 0.48)
            const size = 0.048 + (v > 0.5 ? 0.008 : 0) + rnd() * 0.007
            pushBird(x, y + jy, 0.10 + (rnd() - 0.5) * 0.06, size, cf * -0.22 + (rnd() - 0.5) * 0.28, colT, 1)
        }
    }

    // 3. S-CURVED NECK
    const neckSteps = compact ? 11 : 15
    for (let i = 0; i < neckSteps; i++) {
        const s = i / (neckSteps - 1)
        // Graceful S-curve: sweeps right then rises up to the head at (-0.01, 0.59)
        const cx = Math.sin(s * Math.PI * 1.4 - 0.4) * 0.058 + 0.022
        const cy = 0.24 + s * 0.34
        const pairCount = s > 0.72 ? 3 : 2
        for (let j = 0; j < pairCount; j++) {
            const off = (j / (pairCount - 1 || 1) - 0.5) * (0.052 - s * 0.010)
            const colT = clamp(Math.abs(off) * 1.2 + (rnd() - 0.5) * 0.05, 0, 0.14)
            pushBird(cx + off, cy, 0.12 + (rnd() - 0.5) * 0.04, 0.04, -0.18 + (rnd() - 0.5) * 0.24, colT, 1)
        }
    }

    // 4. CREST: plumes sweeping back from the crown, drawn first so the head covers their roots
    const crestRamp = [
        [1.0, 0.62, 0.2],
        [1.0, 0.2, 0.5],
        [0.72, 0.2, 0.94],
        [0.2, 0.56, 1.0],
        [0.1, 0.88, 0.95],
    ]
    const crestPlumes = [
        { lift: 1.5, bend: 0.5, len: 0.15 },
        { lift: 1.95, bend: 0.62, len: 0.2 },
        { lift: 2.4, bend: 0.62, len: 0.19 },
        { lift: 2.85, bend: 0.5, len: 0.14 },
    ]
    crestPlumes.forEach(({ lift, bend, len }, plume) => {
        const count = compact ? 7 : 10
        let x = -0.012
        let y = 0.612
        for (let i = 0; i < count; i++) {
            const s = i / (count - 1)
            const dir = lift + bend * s
            x += (Math.cos(dir) * len) / count
            y += (Math.sin(dir) * len) / count
            const colour = crestRamp[Math.round(s * (crestRamp.length - 1))]
            // Longer feathers at the tip give each plume a small fan
            pushBird(x, y, 0.12, 0.018 + s * 0.012, dir - Math.PI, 0.8, 1, i * 0.4 + plume, 0, colour)
        }
    })

    // Rounded golden head on top of the neck
    const headCount = compact ? 26 : 44
    for (let i = 0; i < headCount; i++) {
        // Outer birds first, so the middle of the face lies on top
        const rr = Math.sqrt(1 - i / headCount)
        const a = i * 2.39996
        const gold = [1.0, 0.86 - rr * 0.16, 0.34 - rr * 0.14]
        pushBird(0.012 + Math.cos(a) * rr * 0.062, 0.59 + Math.sin(a) * rr * 0.05, 0.16, 0.024, (rnd() - 0.5) * 0.5, 0.04, 1, i * 0.6, 0, gold)
    }

    // Beak facing right: a short lower half, then a longer upper half that hooks over it
    const beakLine = (points, count, from, to, dark, light) => {
        const [p0, p1, p2] = points
        for (let i = 0; i < count; i++) {
            const s = i / (count - 1)
            const k = 1 - s
            const x = k * k * p0[0] + 2 * k * s * p1[0] + s * s * p2[0]
            const y = k * k * p0[1] + 2 * k * s * p1[1] + s * s * p2[1]
            const dx = k * (p1[0] - p0[0]) + s * (p2[0] - p1[0])
            const dy = k * (p1[1] - p0[1]) + s * (p2[1] - p1[1])
            const colour = dark.map((v, c) => v + (light[c] - v) * s)
            pushBird(x, y, 0.17, from + (to - from) * s, Math.atan2(dy, dx), 0.36, 1, 0, 0, colour)
        }
    }
    const beakCount = compact ? 9 : 14
    beakLine([[0.058, 0.568], [0.09, 0.564], [0.122, 0.556]], beakCount, 0.024, 0.01, [0.86, 0.2, 0.12], [0.92, 0.28, 0.14])
    beakLine([[0.056, 0.59], [0.138, 0.598], [0.15, 0.54]], beakCount + 4, 0.036, 0.009, [1.0, 0.46, 0.14], [1.0, 0.26, 0.16])

    // Eye: a dark dot in a pale ring
    for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        pushBird(0.03 + Math.cos(a) * 0.011, 0.604 + Math.sin(a) * 0.011, 0.18, 0.009, a, 0, 1, 0, 0, [1.0, 0.97, 0.88])
    }
    for (let i = 0; i < 8; i++) {
        pushBird(0.03, 0.604, 0.19, 0.0085, (i / 8) * Math.PI * 2, 0, 1, 0, 0, [0.09, 0.05, 0.15])
    }

    // 5. SEVEN FLOWING TAIL PLUMES WITH DENSE CYAN STARBURST "EYE" RINGS
    const plumeSpecs = [
        { spread: -0.44, len: 0.54, wave: -0.05 },
        { spread: -0.30, len: 0.60, wave: 0.04 },
        { spread: -0.15, len: 0.64, wave: -0.03 },
        { spread: 0.0, len: 0.67, wave: 0.02 },
        { spread: 0.15, len: 0.64, wave: 0.03 },
        { spread: 0.30, len: 0.60, wave: -0.04 },
        { spread: 0.44, len: 0.54, wave: 0.05 },
    ]
    const eyeCyan = [0.08, 0.84, 0.94]
    const eyeGold = [1.0, 0.88, 0.34]
    plumeSpecs.forEach((pl, pIdx) => {
        const stemCount = compact ? 10 : 16
        let ex = 0
        let ey = -0.30
        for (let i = 0; i < stemCount; i++) {
            const s = (i + 0.25) / stemCount
            const x = pl.spread * Math.pow(s, 0.90) + Math.sin(s * Math.PI * 1.4 + pIdx * 0.7) * pl.wave
            const y = -0.30 - pl.len * s
            const colT = clamp(0.16 + s * 0.48 + (pIdx % 2 === 0 ? 0.0 : 0.05), 0.12, 0.66)
            const size = 0.044 - s * 0.006
            // Slight organic jitter + denser top fan
            const copies = s < 0.45 && !compact ? 2 : 1
            for (let c = 0; c < copies; c++) {
                pushBird(
                    x + (rnd() - 0.5) * (copies === 2 ? 0.042 : 0.018),
                    y + (rnd() - 0.5) * 0.018,
                    (rnd() - 0.5) * 0.06,
                    size * (0.9 + rnd() * 0.2),
                    pl.spread * 0.8 + (rnd() - 0.5) * 0.3,
                    colT,
                    2,
                    rnd() * 6.28,
                    s
                )
            }
            if (i === stemCount - 1) {
                ex = x
                ey = y
            }
        }
        // Dense starburst cyan/teal "eye" cluster at tip of each plume
        const ringCount = compact ? 6 : 8
        const ringR = 0.036
        for (let r = 0; r < ringCount; r++) {
            const a = (r / ringCount) * Math.PI * 2
            pushBird(
                ex + Math.cos(a) * ringR,
                ey + Math.sin(a) * ringR * 1.05,
                0.04,
                0.034,
                a - (ex + Math.cos(a) * ringR > 0 ? Math.PI - WING_ANGLE : WING_ANGLE),
                0.98,
                2,
                a,
                1.0,
                eyeCyan
            )
        }
        // Bright golden center jewel
        pushBird(ex, ey, 0.06, 0.036, 0, 0.05, 2, pIdx, 1.0, eyeGold)
    })

    // 6. SPARSE STRAY ORBITING PAPER BIRDS
    const strayCount = compact ? 28 : 56
    for (let i = 0; i < strayCount; i++) {
        const a = rnd() * Math.PI * 2
        const radX = 0.78 + rnd() * 0.50
        const radY = 0.58 + rnd() * 0.42
        const x = Math.cos(a) * radX
        const y = Math.sin(a) * radY + 0.02
        const colT = rnd()
        pushBird(x, y, (rnd() - 0.5) * 0.25, 0.034 + rnd() * 0.016, (rnd() - 0.5) * 0.9, colT, 3, rnd() * 6.28, radX)
    }

    return birds
}

// The paper crane from public/home27/hero/layer-bird.webp, traced fold by fold in the
// picture's own pixels (622 x 360, facing left). Later triangles are drawn over earlier ones.
const TINT = 0 // the bird's own colour
const PAPER = 1 // white inside of the paper
const LIGHT = 2 // the paler side wing
const FLOATS_PER_VERT = 5
const WING_ANGLE = Math.atan2(198, 178) // where the raised wing points
// [tone, shade, a, b, c], a point is [x, y, wing]: wing 1 beats with the raised wing, -1 with the side one
const CRANE = [
    // Raised wing, with its white edge
    [TINT, 0.98, [478, 2, 1], [340, 200], [410, 244]],
    [TINT, 1.22, [478, 2, 1], [318, 196], [345, 208]],
    [PAPER, 1.0, [400, 95, 0.55], [316, 196], [346, 206]],
    // Body behind the side wing
    [TINT, 0.84, [332, 204], [252, 281], [410, 242]],
    [TINT, 0.7, [252, 281], [410, 242], [368, 320]],
    [TINT, 0.92, [410, 242], [433, 343], [360, 316]],
    // Chest and belly
    [TINT, 1.0, [202, 357], [250, 281], [372, 320]],
    [TINT, 0.46, [204, 352], [226, 268], [288, 282]],
    [PAPER, 0.96, [202, 357], [262, 198], [334, 205]],
    [TINT, 0.95, [262, 200], [282, 179], [298, 200]],
    // Neck, folded along its middle
    [TINT, 1.24, [48, 121], [264, 197], [230, 274]],
    [TINT, 1.04, [48, 121], [230, 274], [78, 174]],
    [TINT, 0.78, [78, 174], [230, 274], [202, 357]],
    // Head
    [TINT, 0.62, [4, 191], [48, 121], [78, 174]],
    // Side wing, nearest to us
    [LIGHT, 1.18, [620, 187, -1], [252, 281], [410, 238]],
    [LIGHT, 0.8, [620, 187, -1], [252, 281], [370, 319]],
]

function buildBirdGeometry() {
    const verts = []
    CRANE.forEach(([tone, shade, ...points]) => {
        points.forEach(([x, y, wing = 0]) => {
            verts.push((x - 300) / 240, (200 - y) / 240, tone, shade, wing)
        })
    })
    return new Float32Array(verts)
}

const VS = `#version 300 es
precision highp float;

in vec3 aVert; // x, y, tone
in float aShade;
in float aWing;

in vec3 aPos;
in vec2 aMeta;
in vec3 aColor;
in vec2 aAnim;

uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uScale;
uniform float uTime;
uniform float uProgress;
uniform float uPulseR;
uniform float uPulseAmp;

out vec3 vColor;
out float vAlpha;

void main() {
    float flap = sin(uTime * 4.4 + aAnim.x);
    vec2 p = aVert.xy;

    // Wing tips beat around their roots, the body answers with a small lift
    p.y += flap * (aWing * 0.26 - 0.03);
    p.x += flap * max(aWing, 0.0) * 0.12;

    // A negative size is a bird facing right
    p.x *= sign(aMeta.x);

    // Rotate bird in 2D plane
    float rc = cos(aMeta.y);
    float rs = sin(aMeta.y);
    vec2 rp = vec2(p.x * rc - p.y * rs, p.x * rs + p.y * rc) * abs(aMeta.x);

    vec2 px = uCenter + vec2(aPos.x + rp.x, -(aPos.y + rp.y)) * uScale;
    vec2 ndc = (px / uRes) * 2.0 - 1.0;
    gl_Position = vec4(ndc.x, -ndc.y, clamp(0.0 - aPos.z * 0.35, -0.9, 0.9), 1.0);

    // Expanding ring of light on each progress step forward
    float d = length(aPos.xy);
    float ring = exp(-pow((d - uPulseR) / 0.11, 2.0)) * uPulseAmp;

    float bright = (0.96 + 0.24 * uProgress) * aShade + aAnim.y * 0.26;
    vec3 paper = aColor;
    if (aVert.z > 1.5) paper = mix(aColor, mix(vec3(1.0, 0.86, 0.46), vec3(0.8, 0.88, 1.0), aColor.b), 0.16);
    else if (aVert.z > 0.5) paper = mix(aColor, vec3(1.0, 0.95, 0.88), 0.5);
    vec3 c = paper * bright;
    c = mix(c, pow(max(c, vec3(0.0)), vec3(0.88)), 0.45);
    c += vec3(1.0, 0.86, 0.48) * ring * 0.95;

    vColor = clamp(c, 0.0, 1.0);
    vAlpha = 1.0;
}
`

const FS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
out vec4 o;
void main() {
    o = vec4(vColor, vAlpha);
}
`

function compileShader(gl, type, src) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const msg = gl.getShaderInfoLog(s)
        gl.deleteShader(s)
        throw new Error(`Phoenix shader compile error: ${msg}`)
    }
    return s
}

/**
 * Mounts the WebGL2 phoenix simulation on `canvas`.
 * Pass `{ centerInCanvas: true }` when the canvas fills only a single column (e.g. Login page).
 */
export function createPhoenixScene(canvas, glowEl, { centerInCanvas = false } = {}) {
    const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        powerPreference: 'high-performance',
    })
    if (!gl) return null

    const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const vs = compileShader(gl, gl.VERTEX_SHADER, VS)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS)
    const prog = gl.createProgram()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const msg = gl.getProgramInfoLog(prog)
        gl.deleteProgram(prog)
        throw new Error(`Phoenix program link error: ${msg}`)
    }

    const loc = {
        aVert: gl.getAttribLocation(prog, 'aVert'),
        aShade: gl.getAttribLocation(prog, 'aShade'),
        aWing: gl.getAttribLocation(prog, 'aWing'),
        aPos: gl.getAttribLocation(prog, 'aPos'),
        aMeta: gl.getAttribLocation(prog, 'aMeta'),
        aColor: gl.getAttribLocation(prog, 'aColor'),
        aAnim: gl.getAttribLocation(prog, 'aAnim'),
        uRes: gl.getUniformLocation(prog, 'uRes'),
        uCenter: gl.getUniformLocation(prog, 'uCenter'),
        uScale: gl.getUniformLocation(prog, 'uScale'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uProgress: gl.getUniformLocation(prog, 'uProgress'),
        uPulseR: gl.getUniformLocation(prog, 'uPulseR'),
        uPulseAmp: gl.getUniformLocation(prog, 'uPulseAmp'),
    }

    const isCompactInit = (canvas.clientWidth || window.innerWidth) < 600
    let birds = buildPhoenix(isCompactInit)
    const birdGeom = buildBirdGeometry()
    const vertsPerBird = birdGeom.length / FLOATS_PER_VERT
    const FLOATS_PER_INST = 10
    let instData = new Float32Array(birds.length * FLOATS_PER_INST)

    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)

    const geomBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, geomBuf)
    gl.bufferData(gl.ARRAY_BUFFER, birdGeom, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(loc.aVert)
    gl.vertexAttribPointer(loc.aVert, 3, gl.FLOAT, false, 20, 0)
    gl.enableVertexAttribArray(loc.aShade)
    gl.vertexAttribPointer(loc.aShade, 1, gl.FLOAT, false, 20, 12)
    gl.enableVertexAttribArray(loc.aWing)
    gl.vertexAttribPointer(loc.aWing, 1, gl.FLOAT, false, 20, 16)

    const instBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
    gl.bufferData(gl.ARRAY_BUFFER, instData, gl.DYNAMIC_DRAW)

    const bindInst = (attr, size, offsetFloats) => {
        gl.enableVertexAttribArray(attr)
        gl.vertexAttribPointer(attr, size, gl.FLOAT, false, FLOATS_PER_INST * 4, offsetFloats * 4)
        gl.vertexAttribDivisor(attr, 1)
    }
    bindInst(loc.aPos, 3, 0)
    bindInst(loc.aMeta, 2, 3)
    bindInst(loc.aColor, 3, 5)
    bindInst(loc.aAnim, 2, 8)
    gl.bindVertexArray(null)

    let W = 1
    let H = 1
    let dpr = 1
    let centerX = 0.5
    let centerY = 0.5
    let scale = 200
    let compactNow = isCompactInit

    const rebuildForCompact = (nextCompact) => {
        if (nextCompact === compactNow) return
        compactNow = nextCompact
        birds = buildPhoenix(compactNow)
        instData = new Float32Array(birds.length * FLOATS_PER_INST)
        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
        gl.bufferData(gl.ARRAY_BUFFER, instData, gl.DYNAMIC_DRAW)
    }

    const resize = () => {
        const cw = canvas.clientWidth || window.innerWidth
        const ch = canvas.clientHeight || window.innerHeight
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        W = Math.max(1, Math.round(cw * dpr))
        H = Math.max(1, Math.round(ch * dpr))
        if (canvas.width !== W || canvas.height !== H) {
            canvas.width = W
            canvas.height = H
        }
        rebuildForCompact(cw < 600)

        if (centerInCanvas) {
            centerX = cw * 0.5 * dpr
            centerY = (cw < 600 ? ch * 0.60 : ch * 0.57) * dpr
            scale = Math.min(cw * 0.44, ch * 0.37, 340) * dpr
        } else if (window.innerWidth > 1000) {
            const side = clamp(cw * 0.05, 16, 76)
            const rightSheetW = Math.min(640, Math.max(0, cw - side * 2 - 48))
            const leftZoneW = Math.max(240, cw - rightSheetW - side * 2)
            centerX = (side + leftZoneW * 0.46) * dpr
            centerY = Math.max(ch * 0.63, 390) * dpr
            scale = Math.min(leftZoneW * 0.46, ch * 0.315, 340) * dpr
        } else {
            centerX = cw * 0.5 * dpr
            centerY = (cw < 600 ? ch * 0.62 : ch * 0.59) * dpr
            scale = Math.min(cw * 0.44, ch * 0.34, 260) * dpr
        }

        if (glowEl) {
            glowEl.style.left = `${centerX / dpr}px`
            glowEl.style.top = `${centerY / dpr}px`
            const gw = Math.round((scale / dpr) * 2.55)
            const gh = Math.round((scale / dpr) * 2.05)
            glowEl.style.width = `${gw}px`
            glowEl.style.height = `${gh}px`
        }
    }

    let progress = 0
    let targetProgress = 0
    let pulseR = -1
    let pulseAmp = 0
    let introT = reduceMotion ? 10 : 0
    let time = 0
    let lastNow = performance.now()
    let rafId = 0
    let destroyed = false

    // Smoothly interpolated pointer state for velvety parting animation
    const ptr = {
        tx: 0,
        ty: 0,
        sx: 0,
        sy: 0,
        active: false,
        power: 0, // fades 0 <-> 1 smoothly when cursor enters/leaves
    }

    const renderFrame = (dt) => {
        if (destroyed) return
        if (!reduceMotion) {
            time += dt
            introT += dt
        }
        progress += (targetProgress - progress) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 3.8))

        // Ring-of-light expansion when user finishes another required field
        if (pulseAmp > 0.005) {
            pulseR += dt * 1.55
            pulseAmp *= Math.exp(-dt * 1.45)
        } else {
            pulseAmp = 0
        }

        // Smooth cursor follow & enter/leave fade
        const ptrLerp = 1 - Math.exp(-dt * 8.5)
        const pwrLerp = 1 - Math.exp(-dt * (ptr.active ? 7.0 : 4.2))
        ptr.sx += (ptr.tx - ptr.sx) * ptrLerp
        ptr.sy += (ptr.ty - ptr.sy) * ptrLerp
        ptr.power += ((ptr.active ? 1 : 0) - ptr.power) * pwrLerp

        // Convert smoothed pointer into phoenix-local normalized space
        const pxNorm = (ptr.sx * dpr - centerX) / scale
        const pyNorm = -(ptr.sy * dpr - centerY) / scale
        const clearR = 0.34 // generous smooth circular clearing radius
        const birdLerp = reduceMotion ? 1 : 1 - Math.exp(-dt * 7.2)

        const wingOpen = 0.80 + 0.20 * progress

        for (let i = 0; i < birds.length; i++) {
            const b = birds[i]

            // Smooth spiral-in entrance on load
            const eIn = reduceMotion ? 1 : smooth(b.inDelay, b.inDelay + 1.45, introT)
            const inv = 1 - eIn
            const spiralAng = b.inAngle + inv * 2.8
            let tx = b.hx
            let ty = b.hy
            let tz = b.hz

            if (b.kind === 0) {
                const foldX = wingOpen
                tx = b.hx * (0.48 + 0.52 * foldX)
                ty = b.hy + (1 - foldX) * (0.06 + b.extra * 0.16)
                tz += (1 - foldX) * 0.22 * b.extra
                ty += Math.sin(time * 1.9 - b.extra * 2.2) * (0.022 + 0.018 * progress) * b.extra
            } else if (b.kind === 2) {
                tx += Math.sin(time * 1.65 - b.extra * 3.2 + b.hx * 2.2) * 0.026 * b.extra
            } else if (b.kind === 3) {
                const orb = time * 0.18 * b.speed + b.phase
                const rr = 0.88 + 0.16 * Math.sin(time * 0.55 + b.phase)
                tx = b.hx * rr + Math.cos(orb) * 0.08
                ty = b.hy * rr + Math.sin(orb * 1.1) * 0.07
            } else {
                ty += Math.sin(time * 1.9) * 0.012
            }

            tx += Math.cos(spiralAng) * b.inDist * inv * inv
            ty += Math.sin(spiralAng) * b.inDist * inv * inv

            // Analytic target displacement for silky-smooth circular parting around the cursor
            let targetOx = 0
            let targetOy = 0
            let targetAng = 0
            if (!reduceMotion && ptr.power > 0.004) {
                const dx = tx - pxNorm
                const dy = ty - pyNorm
                const d = Math.hypot(dx, dy)
                if (d < clearR) {
                    // Push birds smoothly onto the circular rim around the arrow
                    const nx = dx / Math.max(d, 0.0001)
                    const ny = dy / Math.max(d, 0.0001)
                    const falloff = smooth(0, 1, 1 - d / clearR)
                    const targetDist = clearR * (0.86 + 0.18 * falloff)
                    const pushMag = (targetDist - d) * falloff * ptr.power
                    targetOx = nx * pushMag
                    targetOy = ny * pushMag
                    targetAng = Math.atan2(ny, nx) * falloff * ptr.power * 0.28
                }
            }

            // Exponential damping: buttery smooth glide outward & effortless glide back
            b.ox += (targetOx - b.ox) * birdLerp
            b.oy += (targetOy - b.oy) * birdLerp
            b.dAng += (targetAng - b.dAng) * birdLerp

            const glowBoost = Math.min(1, Math.hypot(b.ox, b.oy) * 3.4)
            const base = i * FLOATS_PER_INST
            instData[base] = tx + b.ox
            instData[base + 1] = ty + b.oy
            instData[base + 2] = tz
            instData[base + 3] = b.size * (0.74 + 0.26 * eIn)
            instData[base + 4] = b.angle + b.dAng + inv * 1.2
            instData[base + 5] = b.r
            instData[base + 6] = b.g
            instData[base + 7] = b.b
            instData[base + 8] = b.phase
            instData[base + 9] = glowBoost
        }

        gl.viewport(0, 0, W, H)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

        gl.useProgram(prog)
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData)

        gl.uniform2f(loc.uRes, W, H)
        gl.uniform2f(loc.uCenter, centerX, centerY)
        gl.uniform1f(loc.uScale, scale)
        gl.uniform1f(loc.uTime, time)
        gl.uniform1f(loc.uProgress, progress)
        gl.uniform1f(loc.uPulseR, pulseR)
        gl.uniform1f(loc.uPulseAmp, pulseAmp)

        gl.drawArraysInstanced(gl.TRIANGLES, 0, vertsPerBird, birds.length)
        gl.bindVertexArray(null)
    }

    const loop = (now) => {
        if (destroyed) return
        const dt = clamp((now - lastNow) / 1000, 0.001, 0.05)
        lastNow = now
        renderFrame(dt)
        if (!reduceMotion) {
            rafId = requestAnimationFrame(loop)
        }
    }

    const onContextLost = (e) => {
        e.preventDefault()
        cancelAnimationFrame(rafId)
    }

    canvas.addEventListener('webglcontextlost', onContextLost)
    const ro = new ResizeObserver(() => {
        resize()
        if (reduceMotion) renderFrame(0.016)
    })
    ro.observe(canvas)
    resize()
    renderFrame(0.016)
    if (!reduceMotion) {
        rafId = requestAnimationFrame(loop)
    }

    return {
        setProgress(p) {
            targetProgress = clamp(p, 0, 1)
            if (reduceMotion) renderFrame(0.016)
        },
        pulse() {
            if (reduceMotion) return
            pulseR = 0.05
            pulseAmp = 1.0
        },
        setPointer(clientX, clientY) {
            const rect = canvas.getBoundingClientRect()
            const x = clientX - rect.left
            const y = clientY - rect.top
            const inside = x >= 0 && x <= rect.width && y >= 0 && y <= rect.height
            if (inside && !ptr.active) {
                // Seed smoothed coords on entry so the circle opens cleanly at the pointer
                ptr.sx = x
                ptr.sy = y
            }
            ptr.tx = x
            ptr.ty = y
            ptr.active = inside
        },
        clearPointer() {
            ptr.active = false
        },
        destroy() {
            destroyed = true
            cancelAnimationFrame(rafId)
            ro.disconnect()
            canvas.removeEventListener('webglcontextlost', onContextLost)
            gl.deleteBuffer(geomBuf)
            gl.deleteBuffer(instBuf)
            gl.deleteVertexArray(vao)
            gl.deleteProgram(prog)
        },
    }
}
