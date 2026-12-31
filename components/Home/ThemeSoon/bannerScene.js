/**
 * The banner, broken into gold blocks that fly in and lock together. Plain WebGL2, loaded only
 * when needed. One unit is one CSS pixel, so the finished wall lies exactly on the real <h2>.
 *
 *   state.progress  0 = scattered, 1 = the whole banner
 */

const ROWS = 6
const DUST = 260

const BLOCK_VS = `#version 300 es
precision highp float;
in vec3 aPos,aNor,aMid;in vec2 aUv,aFace;in float aKind;in vec2 aSeed;
uniform float uP,uT,uD,uLoose;uniform vec2 uSize,uPointer;
out vec3 vN,vP;out vec2 vUv,vFace;out float vKind,vJoin,vHeal;
vec3 turn(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}
vec3 rnd(float n){return fract(sin(vec3(n,n+17.3,n+41.7))*vec3(43758.5,22578.1,19642.3))*2.-1.;}
void main(){
 // Blocks join in reading order, so the words appear one after another.
 float q=clamp(uP*1.6-aSeed.x*.6,0.,1.);
 float away=pow(1.-q,3.);
 vec3 r=rnd(aSeed.y),axis=normalize(r+vec3(.01,.02,.03));
 float tumble=away*(7.+r.x*4.)+away*uT*(.35+.3*r.y);
 vec3 local=turn(aPos*mix(1.,uLoose*(.75+.5*abs(r.y)),smoothstep(0.,.5,away)),axis,tumble);
 vec3 far=vec3(r.x*uSize.x*.6,r.y*uSize.y*.56,(r.z*.55-.2)*uD);
 float a=away*1.3+away*uT*.06;
 far=vec3(far.x*cos(a)+far.z*sin(a),far.y+sin(uT*.6+aSeed.y)*uSize.y*.02,far.z*cos(a)-far.x*sin(a));
 far.xy+=uPointer*vec2(-.05,.05)*uSize*(1.+far.z/uD);
 far.z=min(far.z,uD*.42);
 vec3 p=mix(aMid,far,away)+local;
 vN=turn(aNor,axis,tumble);vP=p/uD;vUv=aUv;vFace=aFace;vKind=aKind;
 vJoin=smoothstep(.9,1.,q);
 vHeal=smoothstep(.55,.92,q)*(1.-smoothstep(.96,1.,q));
 float w=(uD-p.z)/uD;
 gl_Position=vec4(p.xy*2./uSize,-p.z/(uD*1.6)*w,w);
}`

const BLOCK_FS = `#version 300 es
precision highp float;
in vec3 vN,vP;in vec2 vUv,vFace;in float vKind,vJoin,vHeal;
uniform sampler2D uTex;uniform vec2 uPointer;out vec4 o;
// A dark studio with a few warm strip lights: this is what makes it read as metal.
vec3 studio(vec3 d){
 d.xy+=vec2(uPointer.x,-uPointer.y)*.3;
 vec3 c=mix(vec3(.1,.055,.02),vec3(.78,.5,.2),smoothstep(-.8,.9,d.y));
 c+=vec3(1.5,1.1,.62)*smoothstep(.16,.0,abs(d.y-.42-d.x*.18))*smoothstep(-.9,.2,d.z+.5);
 c+=vec3(1.25,.72,.3)*smoothstep(.12,.0,abs(d.x+.62));
 c+=vec3(1.1,.55,.2)*smoothstep(.2,.0,abs(d.x-.78))*.8;
 return c;}
void main(){
 vec3 n=normalize(vN),v=normalize(vec3(0.,0.,1.)-vP);
 if(dot(n,v)<0.)n=-n;
 vec3 gold=vec3(1.,.73,.3),light=studio(reflect(-v,n)),c;
 if(vKind>1.5){ // lit windows on the short ends
  vec2 f=abs(fract(vFace*4.)-.5);
  float pane=smoothstep(.46,.36,max(f.x,f.y));
  c=mix(vec3(.12,.05,.015),vec3(1.,.72,.3)*(.75+.5*light.g),pane);
 }else{
  c=light*gold;
  c=c/(c+.62)*1.5;
 }
 c*=mix(.4,1.,smoothstep(-.75,.35,vP.z));
 if(vKind<.5){ // the face that carries its piece of the banner
  vec3 piece=texture(uTex,vUv).rgb;
  c=mix(piece*(.42+.6*light.g)*mix(.5,1.,smoothstep(-.75,.35,vP.z)),piece,vJoin);
 }
 vec2 e=min(vFace,1.-vFace);
 c+=vec3(1.,.5,.14)*(smoothstep(.14,.0,min(e.x,e.y))*1.5+.18)*vHeal;
 o=vec4(c,1.);
}`

const DUST_VS = `#version 300 es
precision highp float;
in vec4 aD;uniform float uP,uT,uDpr;out float vA;
void main(){
 float a=aD.x*6.283+uT*(.03+.05*aD.w),r=mix(1.25,.8,uP)*(.2+aD.y);
 gl_Position=vec4(cos(a)*r,(aD.z-.5)*1.9+sin(uT*.5+aD.x*40.)*.05,0.,1.);
 gl_PointSize=uDpr*(1.2+3.*aD.w*aD.w);
 vA=(.25+.75*aD.w)*(.55+.45*sin(uT*(1.+aD.y*2.)+aD.x*90.));
}`

const DUST_FS = `#version 300 es
precision mediump float;in float vA;out vec4 o;
void main(){float d=length(gl_PointCoord-.5);o=vec4(vec3(1.,.72,.34)*smoothstep(.5,.0,d)*vA*.75,0.);}`

const clamp = (min, value, max) => Math.min(max, Math.max(min, value))

/** Paints the banner as the stylesheet draws it: beam, lit windows, words and the dark side below. */
function paintBanner(banner, width, height, side, scale) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round((height + side) * scale)
    const c = canvas.getContext('2d')
    c.scale(canvas.width / width, canvas.height / (height + side))
    c.fillStyle = '#8a3506'
    c.fillRect(0, 0, width, height + side)

    const angle = (100 * Math.PI) / 180
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)]
    const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
    const beam = c.createLinearGradient(width / 2 - dx * half, height / 2 - dy * half, width / 2 + dx * half, height / 2 + dy * half)
    ;[[0, '#d9861a'], [0.34, '#ffc93f'], [0.52, '#ffe06a'], [0.74, '#f5a828'], [1, '#cf7414']].forEach((stop) => beam.addColorStop(...stop))
    c.fillStyle = beam
    c.fillRect(0, 0, width, height)

    const end = parseFloat(getComputedStyle(banner, '::before').width) || width * 0.08
    const bar = clamp(2, window.innerWidth * 0.003, 5)
    ;[0, width - end].forEach((x) => {
        c.save()
        c.beginPath()
        c.rect(x, 0, end, height)
        c.clip()
        c.save()
        c.translate(x + end / 2, height * 0.45)
        c.scale(end / 2, height * 0.55)
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2)
        ;[[0, '#fff0a8'], [0.42, '#ffb52e'], [1, '#a8480c']].forEach((stop) => glow.addColorStop(...stop))
        c.fillStyle = glow
        c.fillRect(-2, -2, 4, 4)
        c.restore()
        c.fillStyle = '#2a0f04'
        const pane = end / 4
        for (let i = 0; i < 4; i++) c.fillRect(x + i * pane, 0, bar, height)
        for (let y = height; y > 0; y -= pane) c.fillRect(x, y - bar, end, bar)
        c.restore()
    })

    const words = banner.querySelector('span')
    const style = getComputedStyle(words)
    c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    c.fillStyle = style.color
    const m = c.measureText(words.textContent)
    const line = parseFloat(style.lineHeight)
    const baseline = parseFloat(style.paddingTop) + (line - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent
    c.fillText(words.textContent, end + parseFloat(style.paddingLeft), baseline)
    return canvas
}

/** Bricks of uneven length, all cut from one slab whose front lies at z = 0. */
function buildBlocks(left, top, width, height) {
    const h = height / ROWS
    const depth = h * 0.9
    const out = []
    let seed = 7
    const random = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
    }
    const block = (x, y, w) => {
        const mid = [left + x + w / 2, top - y - h / 2, 0]
        const order = clamp(0, (x / width) * 0.72 + random() * 0.28, 1)
        const id = out.length * 0.0137 + 1
        const [X, Y] = [w / 2, h / 2]
        // [normal, corners, kind]: 0 = banner face, 1 = plain gold, 2 = lit windows
        const faces = [
            [[0, 0, 1], [[-X, Y, 0], [X, Y, 0], [X, -Y, 0], [-X, -Y, 0]], 0],
            [[0, 0, -1], [[X, Y, -depth], [-X, Y, -depth], [-X, -Y, -depth], [X, -Y, -depth]], 1],
            [[0, 1, 0], [[-X, Y, -depth], [X, Y, -depth], [X, Y, 0], [-X, Y, 0]], 1],
            [[0, -1, 0], [[-X, -Y, 0], [X, -Y, 0], [X, -Y, -depth], [-X, -Y, -depth]], 1],
            [[1, 0, 0], [[X, Y, 0], [X, Y, -depth], [X, -Y, -depth], [X, -Y, 0]], 2],
            [[-1, 0, 0], [[-X, Y, -depth], [-X, Y, 0], [-X, -Y, 0], [-X, -Y, -depth]], 2],
        ]
        const square = [[0, 0], [1, 0], [1, 1], [0, 1]]
        faces.forEach(([normal, corners, kind]) => {
            ;[0, 1, 2, 0, 2, 3].forEach((k) => {
                const p = corners[k]
                out.push(...p, ...normal, ...mid, (x + X + p[0]) / width, (y + Y - p[1]) / height, ...square[k], kind, order, id)
            })
        })
    }
    for (let row = 0; row < ROWS; row++) {
        let x = 0
        while (x < width) {
            let w = h * (1.3 + random() * 1.7)
            if (width - x - w < h * 1.2) w = width - x
            block(x, row * h, w)
            x += w
        }
    }
    return { data: new Float32Array(out), brick: h }
}

function makeProgram(gl, vs, fs) {
    const program = gl.createProgram()
    ;[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, src)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
    })
    gl.linkProgram(program)
    const cache = {}
    return { program, u: (name) => (cache[name] ??= gl.getUniformLocation(program, name)) }
}

/** Lets the driver compile in the background, so scrolling never waits for it. */
async function whenLinked(gl, programs) {
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    if (parallel) {
        const done = () => programs.every((p) => gl.isContextLost() || gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))
        while (!done()) await new Promise((resolve) => setTimeout(resolve, 30))
    }
    programs.forEach((p) => {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Theme banner shader: ${gl.getProgramInfoLog(p)}`)
    })
}

function makeMesh(gl, program, layout) {
    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    const stride = layout.reduce((sum, [, size]) => sum + size, 0)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    let offset = 0
    layout.forEach(([name, size]) => {
        const loc = gl.getAttribLocation(program, name)
        if (loc >= 0) {
            gl.enableVertexAttribArray(loc)
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4)
        }
        offset += size
    })
    const mesh = { vao, buffer, count: 0 }
    mesh.fill = (data) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        mesh.count = data.length / stride
    }
    return mesh
}

/** Resolves to null when WebGL2 is missing, so the caller can keep the plain banner. */
export async function createBannerScene(canvas, banner) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' })
    if (!gl) return null

    const blocks = makeProgram(gl, BLOCK_VS, BLOCK_FS)
    const dust = makeProgram(gl, DUST_VS, DUST_FS)
    const { fontSize, fontFamily } = getComputedStyle(banner)
    await Promise.all([
        whenLinked(gl, [blocks.program, dust.program]),
        document.fonts?.load(`${fontSize} ${fontFamily}`, banner.textContent).catch(() => {}),
    ])

    const wall = makeMesh(gl, blocks.program, [['aPos', 3], ['aNor', 3], ['aMid', 3], ['aUv', 2], ['aFace', 2], ['aKind', 1], ['aSeed', 2]])
    const specks = makeMesh(gl, dust.program, [['aD', 4]])
    specks.fill(Float32Array.from({ length: DUST * 4 }, Math.random))
    const texture = gl.createTexture()

    const state = { progress: 0 }
    const scene = { state, onLost: null }
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    let time = 0
    let dpr = 1
    let size = null
    let measured = ''
    let lost = false

    const layout = () => {
        const [W, H, w, h] = [canvas.clientWidth, canvas.clientHeight, banner.offsetWidth, banner.offsetHeight]
        dpr = Math.min(window.devicePixelRatio || 1, 1.75)
        const key = [W, H, w, h, dpr].join()
        if (lost || !W || !H || !w || !h || key === measured) return
        measured = key
        canvas.width = Math.round(W * dpr)
        canvas.height = Math.round(H * dpr)

        const side = clamp(8, window.innerWidth * 0.013, 22)
        const { data, brick } = buildBlocks(banner.offsetLeft - W / 2, H / 2 - banner.offsetTop, w, h + side)
        wall.fill(data)
        size = { W, H, D: Math.max(W, H) * 1.1, loose: clamp(1, (Math.sqrt(W * H) * 0.05) / brick, 6) }

        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintBanner(banner, w, h, side, dpr))
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    }
    const observer = new ResizeObserver(layout)
    observer.observe(canvas)
    observer.observe(banner)
    layout()

    const handleLost = (e) => {
        e.preventDefault()
        lost = true
        scene.onLost?.()
    }
    canvas.addEventListener('webglcontextlost', handleLost)

    scene.point = (x, y) => {
        pointer.tx = x
        pointer.ty = y
    }

    scene.tick = (dt) => {
        if (lost || !size) return
        time += Math.min(dt, 0.05)
        const ease = 1 - Math.exp(-dt * 5)
        pointer.x += (pointer.tx - pointer.x) * ease
        pointer.y += (pointer.ty - pointer.y) * ease

        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

        gl.enable(gl.DEPTH_TEST)
        gl.disable(gl.BLEND)
        gl.useProgram(blocks.program)
        gl.uniform1f(blocks.u('uP'), state.progress)
        gl.uniform1f(blocks.u('uT'), time)
        gl.uniform1f(blocks.u('uD'), size.D)
        gl.uniform1f(blocks.u('uLoose'), size.loose)
        gl.uniform2f(blocks.u('uSize'), size.W, size.H)
        gl.uniform2f(blocks.u('uPointer'), pointer.x, pointer.y)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.bindVertexArray(wall.vao)
        gl.drawArrays(gl.TRIANGLES, 0, wall.count)

        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.useProgram(dust.program)
        gl.uniform1f(dust.u('uP'), state.progress)
        gl.uniform1f(dust.u('uT'), time)
        gl.uniform1f(dust.u('uDpr'), dpr)
        gl.bindVertexArray(specks.vao)
        gl.drawArrays(gl.POINTS, 0, specks.count)
        gl.bindVertexArray(null)
    }

    scene.destroy = () => {
        observer.disconnect()
        canvas.removeEventListener('webglcontextlost', handleLost)
        ;[wall, specks].forEach((m) => {
            gl.deleteVertexArray(m.vao)
            gl.deleteBuffer(m.buffer)
        })
        gl.deleteTexture(texture)
        gl.deleteProgram(blocks.program)
        gl.deleteProgram(dust.program)
    }

    return scene
}
