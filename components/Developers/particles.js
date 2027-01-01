import { clamp, lerp, noise } from './noise'

/*
 * Draws the coords' pictures. Between two pictures the first one falls apart into particles,
 * which fly over and settle as the second one. Near the pointer a picture turns to particles too.
 */

// The part of a change that one particle needs for its own flight
const FLIGHT = 0.52

// Black and white with a little warmth, so faces stay natural against the red
const RAMP = `vec3 ramp(float l){
    vec3 dark=vec3(.05,.03,.032),middle=vec3(.45,.39,.385),light=vec3(1.,.955,.925);
    return l<.5?mix(dark,middle,smoothstep(0.,.5,l)):mix(middle,light,smoothstep(.5,.96,l));
}`

const PARTICLE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;   // x, y, brightness, size in the first picture
layout(location=1) in vec4 b;   // the same in the second picture
layout(location=2) in vec2 q;   // place in the order of leaving, and a random number
uniform vec2 uStage,uPointer;
uniform float uPart,uTime,uHover,uDensity,uSpread,uCloudA,uCloudB,uRadius,uSpecks;
out vec2 v;
void main(){
    float r=q.x,s=q.y,w=${FLIGHT.toFixed(2)};
    float t=clamp((uPart-r*(1.-w))/w,0.,1.),e=t*t*(3.-2.*t),bow=sin(3.14159*t);
    vec2 p=mix(a.xy,b.xy,e);
    float n=sin(p.x*.0052+uTime*.35+s*2.)+sin(p.y*.0071-uTime*.27+s*5.);
    float m=cos(p.y*.0047+uTime*.3)+cos(p.x*.0066+s*3.);
    float angle=s*6.283+n*1.6;
    p+=bow*uSpread*(vec2(n,m)*.55+vec2(cos(angle),sin(angle))*(.15+1.1*s*s*s)+vec2(0.,-.35));
    float seen=smoothstep(0.,.03,t)*(1.-smoothstep(.97,1.,t));
    seen=max(seen,max(uCloudA*step(t,.5),uCloudB*step(.5,t)));
    if(uCloudA>.5)p+=(1.-e)*vec2(sin(uTime*.5+s*40.),cos(uTime*.4+r*50.))*16.;
    vec2 d=p-uPointer;
    float l=length(d)+.001,k=uHover*exp(-l*l/(uRadius*uRadius));
    p+=(d/l)*k*(40.+170.*s)+k*vec2(-d.y,d.x)/l*80.*sin(uTime*1.7+s*6.);
    seen=max(seen,smoothstep(.12,.4,k));
    float size=mix(a.w,b.w,e)*(1.+bow*(.35+2.2*step(.965,s)))*(1.+k*.5);
    float light=mix(a.z,b.z,e);
    // A few never settle: they drift about as specks, drawn behind the picture
    bool speck=s<.012;
    if(speck!=(uSpecks>.5))seen=0.;
    else if(speck){
        p=vec2(mod(a.x+sin(uTime*.2+r*30.)*60.+uTime*14.*(r-.5),uStage.x),
               uStage.y-mod(uStage.y-a.y+uTime*(18.+60.*r),uStage.y));
        seen=.75;light=.8;size=uDensity*(2.+3.*r);
    }
    gl_Position=vec4(p/uStage*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    gl_PointSize=size*uDensity;
    v=vec2(light,seen);
}`

const PARTICLE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v;out vec4 colour;
${RAMP}
void main(){
    if(v.y<.02)discard;
    float a=smoothstep(.5,.36,length(gl_PointCoord-.5))*v.y;
    colour=vec4(ramp(v.x)*a,a);
}`

const PICTURE_VERTEX = `#version 300 es
layout(location=0) in vec2 a;
uniform vec2 uStage;uniform vec4 uBox;
out vec2 u,p;
void main(){
    u=a;p=uBox.xy+a*uBox.zw;
    gl_Position=vec4(p/uStage*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`

const PICTURE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 u,p;
uniform sampler2D uPicture,uOrder;
uniform float uCut,uLeaving,uHover,uRadius;uniform vec2 uPointer;
out vec4 colour;
${RAMP}
float grain(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
void main(){
    vec4 i=texture(uPicture,u);
    if(i.a<.01)discard;
    float n=texture(uOrder,u).r,keep=uLeaving>.5?n-uCut:uCut-n;
    if(keep<0.)discard;
    vec2 d=p-uPointer;
    float k=uHover*exp(-dot(d,d)/(uRadius*uRadius));
    if(k>.10+.42*grain(floor(p/2.)))discard;
    vec3 c=ramp(dot(i.rgb,vec3(.3,.55,.15))/max(i.a,.01));
    float edge=(1.-smoothstep(0.,.022,keep))*step(.001,uCut)*step(uCut,.999);
    c=mix(c,vec3(1.,.86,.62),edge*.85);
    c=mix(c,vec3(1.,.72,.5),smoothstep(.05,.3,k)*.35);
    colour=vec4(c*i.a,i.a);
}`

function program(gl, vertex, fragment) {
    const made = gl.createProgram()
    for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
    ]) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(made, shader)
        gl.deleteShader(shader)
    }
    gl.linkProgram(made)
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return null
    const at = {}
    const count = gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < count; i++) {
        const { name } = gl.getActiveUniform(made, i)
        at[name] = gl.getUniformLocation(made, name)
    }
    return { made, at }
}

function makeCanvas(width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(2, Math.round(width))
    canvas.height = Math.max(2, Math.round(height))
    return canvas
}

/** Puts the portraits of one scene on a canvas of their own. */
function compose(boxes, W, H) {
    const x = Math.max(-40, Math.min(...boxes.map((b) => b.x)))
    const y = Math.max(0, Math.min(...boxes.map((b) => b.y)))
    const width = Math.min(W + 40, Math.max(...boxes.map((b) => b.x + b.w))) - x
    const height = Math.min(H, Math.max(...boxes.map((b) => b.y + b.h))) - y
    const sharp = Math.min(window.devicePixelRatio || 1, 1.5)
    const canvas = makeCanvas(width * sharp, height * sharp)
    const pen = canvas.getContext('2d')
    pen.scale(sharp, sharp)
    boxes.forEach((b) => {
        if (b.image) pen.drawImage(b.image, b.x - x, b.y - y, b.w, b.h)
    })
    return { canvas, box: [x, y, width, height] }
}

/** For browsers without WebGL 2: the same pictures, fading from one to the next. */
function plainPictures(canvas) {
    const pen = canvas.getContext('2d')
    let scenes = []
    let size = [0, 0]
    const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
    const ramp = (l) =>
        l < 0.5
            ? mix([13, 8, 8], [115, 99, 98], l * 2)
            : mix([115, 99, 98], [255, 244, 236], clamp((l - 0.5) / 0.46))
    return {
        build(groups, W, H) {
            size = [W, H]
            canvas.width = W
            canvas.height = H
            scenes = groups.map((boxes) => {
                if (!boxes) return null
                const scene = compose(boxes, W, H)
                const own = scene.canvas.getContext('2d')
                const data = own.getImageData(0, 0, scene.canvas.width, scene.canvas.height)
                const px = data.data
                for (let i = 0; i < px.length; i += 4) {
                    const l = (px[i] * 0.3 + px[i + 1] * 0.55 + px[i + 2] * 0.15) / 255
                    ;[px[i], px[i + 1], px[i + 2]] = ramp(l)
                }
                own.putImageData(data, 0, 0)
                return scene
            })
        },
        draw(at) {
            pen.clearRect(0, 0, ...size)
            const i = clamp(Math.floor(at), 0, Math.max(0, scenes.length - 2))
            for (const [scene, alpha] of [
                [scenes[i], 1 - (at - i)],
                [scenes[i + 1], at - i],
            ]) {
                if (!scene || alpha <= 0) continue
                pen.globalAlpha = clamp(alpha)
                pen.drawImage(scene.canvas, ...scene.box)
            }
        },
        destroy() {},
    }
}

/**
 * `build(groups, W, H)` takes the scenes in order: a list of placed portraits, or null for
 * loose particles. `draw(at, time, pointer)` shows scene `at`; 1.5 is halfway from 1 to 2.
 */
export function createParticles(canvas, { small }) {
    const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
    })
    if (!gl) return plainPictures(canvas)

    const N = small ? 26000 : 54000
    let dots
    let picture
    let corners
    let seeds
    let scenes = []
    let last = null
    let W = 1
    let H = 1
    let density = 1

    const buffer = (data) => {
        const made = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, made)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        return made
    }
    const texture = (source) => {
        const made = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, made)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return made
    }

    const setUp = () => {
        dots = program(gl, PARTICLE_VERTEX, PARTICLE_FRAGMENT)
        picture = program(gl, PICTURE_VERTEX, PICTURE_FRAGMENT)
        corners = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]))
        const order = new Float32Array(N * 2)
        for (let i = 0; i < N; i++) {
            order[i * 2] = i / N
            order[i * 2 + 1] = Math.random()
        }
        seeds = buffer(order)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }

    /** A picture, and the particles that stand for it in the order they leave. */
    const pictureScene = (boxes, seed) => {
        const { canvas: drawn, box } = compose(boxes, W, H)
        const [x, y, width, height] = box

        // When each part of the picture goes: from one side to the other, in ragged patches
        const nw = 180
        const nh = Math.max(2, Math.round((nw * height) / width))
        const orderCanvas = makeCanvas(nw, nh)
        const orderPen = orderCanvas.getContext('2d')
        const pixels = orderPen.createImageData(nw, nh)
        const order = new Float32Array(nw * nh)
        for (let j = 0; j < nh; j++) {
            for (let i = 0; i < nw; i++) {
                const across = seed % 2 ? i / nw : 1 - i / nw
                const patches =
                    noise(i / 26, j / 26, seed) * 0.55 +
                    noise(i / 9, j / 9, seed + 3) * 0.3 +
                    noise(i / 3, j / 3, seed + 7) * 0.15
                const when = clamp(
                    0.5 * (across * 0.75 + (j / nh) * 0.25) + 0.5 * patches,
                    0.01,
                    0.99
                )
                const at = j * nw + i
                order[at] = when
                pixels.data.fill(Math.round(when * 255), at * 4, at * 4 + 3)
                pixels.data[at * 4 + 3] = 255
            }
        }
        orderPen.putImageData(pixels, 0, 0)

        const half = makeCanvas(width / 2, height / 2)
        const halfPen = half.getContext('2d', { willReadFrequently: true })
        halfPen.drawImage(drawn, 0, 0, half.width, half.height)
        const px = halfPen.getImageData(0, 0, half.width, half.height).data
        let solid = 0
        for (let i = 3; i < px.length; i += 4) if (px[i] > 120) solid++
        const size = clamp(Math.sqrt((solid * 4) / N) * 1.5, 1.5, 5)

        const points = []
        for (let tries = 0; points.length < N && tries < N * 30; tries++) {
            const u = Math.random()
            const v = Math.random()
            const i =
                (Math.floor(v * half.height) * half.width + Math.floor(u * half.width)) * 4
            if (px[i + 3] < 120) continue
            points.push([
                x + u * width,
                y + v * height,
                (px[i] * 0.3 + px[i + 1] * 0.55 + px[i + 2] * 0.15) / 255,
                size,
                order[Math.floor(v * nh) * nw + Math.floor(u * nw)],
            ])
        }
        while (points.length < N) points.push([W / 2, H, 0, size, 0.5])
        points.sort((a, b) => a[4] - b[4])

        const data = new Float32Array(N * 4)
        points.forEach((point, i) => {
            for (let k = 0; k < 4; k++) data[i * 4 + k] = point[k]
        })
        // How far the picture is gone once a given share of the particles has left
        const cuts = Array.from(
            { length: 257 },
            (_, i) => points[Math.round((i / 256) * (N - 1))][4]
        )
        cuts[0] = 0
        cuts[256] = 1
        return {
            points: buffer(data),
            cuts,
            box,
            picture: texture(drawn),
            order: texture(orderCanvas),
        }
    }

    /** Loose particles: all over the stage, or above it when they leave for good. */
    const cloudScene = (above) => {
        const data = new Float32Array(N * 4)
        for (let i = 0; i < N; i++) {
            const angle = Math.random() * 6.283
            const r = Math.sqrt(Math.random())
            data[i * 4] = above
                ? Math.random() * W * 1.2 - W * 0.1
                : W / 2 + Math.cos(angle) * r * W * 0.75
            data[i * 4 + 1] = above
                ? -H * (0.1 + Math.random() * 0.9)
                : H / 2 + Math.sin(angle) * r * H * 0.8
            data[i * 4 + 2] = 0.25 + Math.random() * 0.75
            data[i * 4 + 3] = above ? 2.4 : 1.6 + Math.random() * 1.6
        }
        return { points: buffer(data) }
    }

    const clear = () => {
        scenes.forEach((scene) => {
            gl.deleteBuffer(scene.points)
            if (scene.picture) {
                gl.deleteTexture(scene.picture)
                gl.deleteTexture(scene.order)
            }
        })
        scenes = []
    }

    const build = (groups, width, height) => {
        last = [groups, width, height]
        if (gl.isContextLost()) return
        clear()
        W = width
        H = height
        density = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5)
        canvas.width = Math.round(W * density)
        canvas.height = Math.round(H * density)
        scenes = groups.map((boxes, i) =>
            boxes ? pictureScene(boxes, i) : cloudScene(i > 0)
        )
    }

    const cutAt = (cuts, share) => {
        const at = clamp(share) * 256
        const i = Math.floor(at)
        return i >= 256 ? 1 : lerp(cuts[i], cuts[i + 1], at - i)
    }

    const draw = (at, time, pointer) => {
        if (scenes.length < 2 || !dots || !picture || gl.isContextLost()) return
        const i = clamp(Math.floor(at), 0, scenes.length - 2)
        const part = clamp(at - i)
        const from = scenes[i]
        const to = scenes[i + 1]
        const radius = small ? 60 : 105

        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)

        const drawDots = (specks) => {
            const { at: u } = dots
            gl.useProgram(dots.made)
            gl.uniform2f(u.uStage, W, H)
            gl.uniform2f(u.uPointer, pointer.x, pointer.y)
            gl.uniform1f(u.uPart, part)
            gl.uniform1f(u.uTime, time)
            gl.uniform1f(u.uHover, pointer.strength)
            gl.uniform1f(u.uDensity, density)
            gl.uniform1f(u.uSpread, Math.min(W, H) * 0.2)
            gl.uniform1f(u.uCloudA, from.picture ? 0 : 1)
            gl.uniform1f(u.uCloudB, to.picture ? 0 : 1)
            gl.uniform1f(u.uRadius, radius)
            gl.uniform1f(u.uSpecks, specks)
            for (const [slot, data, parts] of [
                [0, from.points, 4],
                [1, to.points, 4],
                [2, seeds, 2],
            ]) {
                gl.bindBuffer(gl.ARRAY_BUFFER, data)
                gl.enableVertexAttribArray(slot)
                gl.vertexAttribPointer(slot, parts, gl.FLOAT, false, 0, 0)
            }
            gl.drawArrays(gl.POINTS, 0, N)
        }
        const drawPicture = (scene, share, leaving) => {
            if (!scene.picture) return
            const { at: u } = picture
            gl.useProgram(picture.made)
            gl.uniform2f(u.uStage, W, H)
            gl.uniform4f(u.uBox, ...scene.box)
            gl.uniform1f(u.uCut, cutAt(scene.cuts, share))
            gl.uniform1f(u.uLeaving, leaving)
            gl.uniform1f(u.uHover, pointer.strength)
            gl.uniform1f(u.uRadius, radius)
            gl.uniform2f(u.uPointer, pointer.x, pointer.y)
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, scene.picture)
            gl.uniform1i(u.uPicture, 0)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, scene.order)
            gl.uniform1i(u.uOrder, 1)
            gl.bindBuffer(gl.ARRAY_BUFFER, corners)
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
            gl.disableVertexAttribArray(1)
            gl.disableVertexAttribArray(2)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }

        drawDots(1)
        const gone = part / (1 - FLIGHT)
        const arrived = (part - FLIGHT) / (1 - FLIGHT)
        if (gone < 1) drawPicture(from, gone, 1)
        if (arrived > 0) drawPicture(to, arrived, 0)
        drawDots(0)
    }

    // Phones may take the graphics memory away while the page is in the background
    const onLost = (event) => event.preventDefault()
    const onRestored = () => {
        scenes = []
        setUp()
        if (last) build(...last)
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    setUp()

    return {
        build,
        draw,
        destroy() {
            canvas.removeEventListener('webglcontextlost', onLost)
            canvas.removeEventListener('webglcontextrestored', onRestored)
            clear()
            gl.deleteBuffer(corners)
            gl.deleteBuffer(seeds)
            if (dots) gl.deleteProgram(dots.made)
            if (picture) gl.deleteProgram(picture.made)
        },
    }
}
