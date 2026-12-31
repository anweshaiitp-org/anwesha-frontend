/**
 * The Palingenesis ring: one gold band with a half twist, looped through itself, that
 * gathers out of floating shards. Plain WebGL2, no dependencies, loaded only when needed.
 *
 *   state.progress  0 = scattered, 1 = whole
 *   state.x, state.y  where the ring sits, in half-canvas units (0, 0 = centre)
 *   state.scale     1 = fills about 80% of the shorter side
 *   state.spin      extra turn in radians (scroll driven)
 */

const CHUNKS = 150
const SEGMENTS = 4
const HALF_WIDTH = 0.25
const HALF_THICKNESS = 0.085
const DUST = 420

const SHARD_VS = `#version 300 es
precision highp float;
in vec3 aPos,aNor;in vec4 aSurf;in vec3 aMid;in vec2 aSeed;
uniform float uP,uT,uAspect,uScale;uniform vec2 uAt;uniform mat3 uRot;
out vec3 vN,vP;out vec4 vS;out float vHeal;
vec3 turn(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}
vec3 rnd(float n){return fract(sin(vec3(n,n+17.3,n+41.7))*vec3(43758.5,22578.1,19642.3))*2.-1.;}
void main(){
 // Shards join in order round the band, so the ring visibly closes.
 float q=clamp(uP*1.5-aSeed.x*.5,0.,1.);
 float e=1.-pow(1.-q,3.),away=1.-e;
 vec3 r=rnd(aSeed.y),axis=normalize(r+vec3(.01,.02,.03));
 float tumble=away*(5.+r.x*3.)+away*uT*(.25+.2*r.y);
 vec3 local=turn(aPos-aMid,axis,tumble)*mix(.8,1.,e);
 vec3 mid=turn(aMid,vec3(0.,1.,0.),away*1.8);
 mid+=normalize(mix(aMid,r,.65)+.001)*away*(1.5+1.7*abs(r.z));
 mid.y+=sin(uT*.6+aSeed.y)*.07*away;
 vec3 p=uRot*(mid+local);
 vN=uRot*turn(aNor,axis,tumble);vP=p;vS=aSurf;
 vHeal=smoothstep(.45,.9,q)*(1.-smoothstep(.93,1.,q)*.98);
 float z=4.6-p.z;
 vec2 s=p.xy*uScale*2.75/z;
 s.x/=max(uAspect,1.);s.y*=min(uAspect,1.);
 gl_Position=vec4((s+uAt)*z,(z-4.6)*.12*z,z);
}`

const SHARD_FS = `#version 300 es
precision highp float;
in vec3 vN,vP;in vec4 vS;in float vHeal;
uniform vec2 uLight;uniform float uT,uGlow;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
// A dark studio with a few warm strip lights: this is what makes it read as metal.
vec3 studio(vec3 d){
 d.xy+=uLight*.35;
 vec3 c=mix(vec3(.1,.055,.02),vec3(.78,.5,.2),smoothstep(-.8,.9,d.y));
 c+=vec3(1.5,1.1,.62)*smoothstep(.16,.0,abs(d.y-.42-d.x*.18))*smoothstep(-.9,.2,d.z+.5);
 c+=vec3(1.25,.72,.3)*smoothstep(.12,.0,abs(d.x+.62));
 c+=vec3(1.1,.55,.2)*smoothstep(.2,.0,abs(d.x-.78))*.8;
 c+=vec3(.3,.12,.03)*smoothstep(-.2,-.95,d.y);
 return c;}
void main(){
 vec3 n=normalize(vN),v=normalize(vec3(0.,0.,4.6)-vP);
 if(dot(n,v)<0.)n=-n;
 vec3 gold=vec3(1.,.73,.3);
 float fres=pow(1.-max(dot(n,v),0.),4.);
 vec3 c;
 if(vS.z>.5){ // jewelled edge
  vec2 g=vec2(vS.x*620.,vS.y*7.),id=floor(g),f=fract(g)-.5;
  float a=h(id)*6.283,b=h(id+9.1);
  vec3 m=normalize(n+vec3(cos(a),sin(a),b-.5)*.55);
  float bead=smoothstep(.52,.12,length(f));
  c=gold*studio(reflect(-v,m))*(.35+.9*bead);
  c+=vec3(1.,.86,.55)*pow(max(dot(reflect(-v,m),normalize(vec3(uLight,1.))),0.),26.)*bead*2.6;
 }else{
  c=studio(reflect(-v,n));
  c=c*mix(gold,vec3(1.,.9,.7),fres)+gold*fres*.4;
  c+=vec3(.55,.3,.09)*smoothstep(.93,1.,abs(vS.y*2.-1.)); // bevel catches light
 }
 // Seams glow while two shards fuse, then cool.
 float seam=smoothstep(.16,.0,min(vS.w,1.-vS.w));
 c+=vec3(1.,.5,.14)*(seam*1.8+.16)*vHeal*uGlow;
 c*=mix(.42,1.,smoothstep(-1.5,1.1,vP.z)); // fall-off gives the loops depth
 c=c/(c+.62)*1.5;
 o=vec4(pow(c,vec3(1.12)),1.);
}`

const DUST_VS = `#version 300 es
precision highp float;
in vec4 aD;uniform float uP,uT,uAspect,uScale,uDpr;uniform vec2 uAt;out float vA;
void main(){
 float a=aD.x*6.283+uT*(.05+.09*aD.w),r=mix(2.6,1.35,uP)*(.45+aD.y);
 float y=(aD.z-.5)*2.6+sin(uT*.5+aD.x*40.)*.1;
 vec3 p=vec3(cos(a)*r,y,sin(a)*r);
 float z=4.6-p.z*.8;vec2 s=p.xy*uScale*2.75/z;
 s.x/=max(uAspect,1.);s.y*=min(uAspect,1.);
 gl_Position=vec4(s+uAt,0.,1.);
 gl_PointSize=uDpr*(1.2+3.2*aD.w*aD.w)*4.6/z;
 vA=(.25+.75*aD.w)*(.55+.45*sin(uT*(1.+aD.y*2.)+aD.x*90.));
}`

const DUST_FS = `#version 300 es
precision mediump float;in float vA;out vec4 o;
void main(){float d=length(gl_PointCoord-.5);o=vec4(vec3(1.,.72,.34)*smoothstep(.5,.0,d)*vA*.75,0.);}`

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => {
    const l = Math.hypot(...a) || 1
    return a.map((v) => v / l)
}

const curve = (t) => {
    const k = 0.4
    return [k * (Math.sin(t) + 2 * Math.sin(2 * t)), k * (Math.cos(t) - 2 * Math.cos(2 * t)), -k * 1.15 * Math.sin(3 * t)]
}

/** Frames along the band. The leftover angle plus half a turn is spread evenly, so it closes. */
function buildFrames(count) {
    const step = (Math.PI * 2) / count
    const frames = []
    let normal = null
    for (let i = 0; i <= count; i++) {
        const t = i * step
        const tangent = norm(add(curve(t + 1e-3), curve(t - 1e-3), -1))
        normal = normal || norm(cross(tangent, [0, 0, 1]))
        normal = norm(add(normal, tangent, -dot(normal, tangent)))
        frames.push({ at: curve(t), tangent, normal })
    }
    const first = frames[0]
    const last = frames[count]
    const gap = Math.atan2(dot(cross(last.normal, first.normal), first.tangent), dot(last.normal, first.normal))
    return frames.map((f, i) => {
        const a = (i / count) * (gap + Math.PI)
        const side = cross(f.tangent, f.normal)
        const wide = norm(add(f.normal.map((v) => v * Math.cos(a)), side, Math.sin(a)))
        return { at: f.at, tangent: f.tangent, wide, thin: cross(f.tangent, wide) }
    })
}

function buildShards() {
    const total = CHUNKS * SEGMENTS
    const frames = buildFrames(total)
    const out = []
    const corner = (f, w, h) => add(add(f.at, f.wide, w * HALF_WIDTH), f.thin, h * HALF_THICKNESS)
    // [corner a, corner b, outward normal, jewelled?]
    const sides = [
        [[-1, 1], [1, 1], (f) => f.thin, 0],
        [[1, 1], [1, -1], (f) => f.wide, 1],
        [[1, -1], [-1, -1], (f) => f.thin.map((v) => -v), 0],
        [[-1, -1], [-1, 1], (f) => f.wide.map((v) => -v), 1],
    ]
    for (let c = 0; c < CHUNKS; c++) {
        const mid = frames[c * SEGMENTS + SEGMENTS / 2].at
        const seed = [c / CHUNKS, c * 12.9898 + 1]
        const push = (p, n, u, v, kind, w) => out.push(...p, ...n, u, v, kind, w, ...mid, ...seed)
        for (let s = 0; s < SEGMENTS; s++) {
            const i = c * SEGMENTS + s
            const f = frames[i]
            const g = frames[i + 1]
            sides.forEach(([a, b, normal, kind]) => {
                const quad = [[f, a, 0, i, s], [g, a, 0, i + 1, s + 1], [g, b, 1, i + 1, s + 1], [f, b, 1, i, s]]
                ;[0, 1, 2, 0, 2, 3].forEach((k) => {
                    const [frame, at, v, along, seg] = quad[k]
                    push(corner(frame, ...at), normal(frame), along / total, v, kind, seg / SEGMENTS)
                })
            })
        }
        // Caps, seen only while the shard is loose.
        ;[[0, -1], [SEGMENTS, 1]].forEach(([s, dir]) => {
            const f = frames[c * SEGMENTS + s]
            const n = f.tangent.map((v) => v * dir)
            const quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
            ;[0, 1, 2, 0, 2, 3].forEach((k) => push(corner(f, ...quad[k]), n, 0, 0.5, 0, 0))
        })
    }
    return new Float32Array(out)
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
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Theme ring shader: ${gl.getProgramInfoLog(p)}`)
    })
}

function makeMesh(gl, program, data, layout) {
    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    const stride = layout.reduce((sum, [, size]) => sum + size, 0)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    let offset = 0
    layout.forEach(([name, size]) => {
        const loc = gl.getAttribLocation(program, name)
        if (loc >= 0) {
            gl.enableVertexAttribArray(loc)
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4)
        }
        offset += size
    })
    return { vao, buffer, count: data.length / stride }
}

/** Column-major rotation: turn about y, then tilt about x. */
const rotation = (x, y) => {
    const [cx, sx, cy, sy] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)]
    return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy])
}

/** Resolves to null when WebGL2 is missing, so the caller can show the still image instead. */
export async function createMobiusScene(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' })
    if (!gl) return null

    const shard = makeProgram(gl, SHARD_VS, SHARD_FS)
    const dust = makeProgram(gl, DUST_VS, DUST_FS)
    await whenLinked(gl, [shard.program, dust.program])
    const shards = makeMesh(gl, shard.program, buildShards(), [['aPos', 3], ['aNor', 3], ['aSurf', 4], ['aMid', 3], ['aSeed', 2]])
    const specks = makeMesh(gl, dust.program, Float32Array.from({ length: DUST * 4 }, Math.random), [['aD', 4]])

    const state = { progress: 0, x: 0, y: 0, scale: 1, spin: 0 }
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    let time = 0
    let dpr = 1
    let lost = false
    const scene = { state, onLost: null }

    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.75)
        const w = Math.round(canvas.clientWidth * dpr)
        const h = Math.round(canvas.clientHeight * dpr)
        if (w && h && (canvas.width !== w || canvas.height !== h)) {
            canvas.width = w
            canvas.height = h
        }
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const handleLost = (e) => {
        e.preventDefault()
        lost = true
        scene.onLost?.()
    }
    canvas.addEventListener('webglcontextlost', handleLost)

    const shared = (p) => {
        gl.useProgram(p.program)
        gl.uniform1f(p.u('uP'), state.progress)
        gl.uniform1f(p.u('uT'), time)
        gl.uniform1f(p.u('uAspect'), canvas.width / canvas.height)
        gl.uniform1f(p.u('uScale'), state.scale)
        gl.uniform2f(p.u('uAt'), state.x, state.y)
    }

    scene.point = (x, y) => {
        pointer.tx = x
        pointer.ty = y
    }

    scene.tick = (dt) => {
        if (lost || !canvas.width) return
        time += Math.min(dt, 0.05)
        const ease = 1 - Math.exp(-dt * 5)
        pointer.x += (pointer.tx - pointer.x) * ease
        pointer.y += (pointer.ty - pointer.y) * ease

        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

        gl.enable(gl.DEPTH_TEST)
        gl.disable(gl.BLEND)
        shared(shard)
        gl.uniformMatrix3fv(shard.u('uRot'), false, rotation(0.5 + pointer.y * 0.35, time * 0.22 + state.spin + pointer.x * 0.55))
        gl.uniform2f(shard.u('uLight'), pointer.x, -pointer.y)
        gl.uniform1f(shard.u('uGlow'), 1)
        gl.bindVertexArray(shards.vao)
        gl.drawArrays(gl.TRIANGLES, 0, shards.count)

        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        shared(dust)
        gl.uniform1f(dust.u('uDpr'), dpr)
        gl.bindVertexArray(specks.vao)
        gl.drawArrays(gl.POINTS, 0, specks.count)
        gl.bindVertexArray(null)
    }

    scene.destroy = () => {
        observer.disconnect()
        canvas.removeEventListener('webglcontextlost', handleLost)
        ;[shards, specks].forEach((m) => {
            gl.deleteVertexArray(m.vao)
            gl.deleteBuffer(m.buffer)
        })
        gl.deleteProgram(shard.program)
        gl.deleteProgram(dust.program)
    }

    return scene
}
