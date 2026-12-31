import React, { useEffect, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import styles from '../components/home27/NotFoundScene.module.css'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// Halftone spotlight color ramp matching the close-up ref: cream white -> hot pink -> violet -> plum
const DOT_STOPS = [
    [0.0, [255, 240, 222]],
    [0.30, [255, 224, 188]],
    [0.54, [239, 15, 126]],
    [0.78, [128, 28, 178]],
    [1.0, [68, 34, 112]],
]

function sampleDotColor(t) {
    const u = clamp(t, 0, 1)
    for (let i = 0; i < DOT_STOPS.length - 1; i++) {
        const [t0, c0] = DOT_STOPS[i]
        const [t1, c1] = DOT_STOPS[i + 1]
        if (u >= t0 && u <= t1) {
            const f = (u - t0) / (t1 - t0)
            return [
                Math.round(c0[0] + (c1[0] - c0[0]) * f),
                Math.round(c0[1] + (c1[1] - c0[1]) * f),
                Math.round(c0[2] + (c1[2] - c0[2]) * f),
            ]
        }
    }
    return DOT_STOPS[DOT_STOPS.length - 1][1]
}

export default function Custom404() {
    const sectionRef = useRef(null)
    const bgCanvasRef = useRef(null)
    const lensCanvasRef = useRef(null)
    const birdCanvasRef = useRef(null)
    const lensFrameRef = useRef(null)
    const dialRef = useRef(null)

    useEffect(() => {
        const section = sectionRef.current
        const bgCanvas = bgCanvasRef.current
        const lensCanvas = lensCanvasRef.current
        const birdCanvas = birdCanvasRef.current
        if (!section || !bgCanvas || !lensCanvas || !birdCanvas) return undefined

        const bgCtx = bgCanvas.getContext('2d')
        const lensCtx = lensCanvas.getContext('2d')
        const birdCtx = birdCanvas.getContext('2d')
        if (!bgCtx || !lensCtx || !birdCtx) return undefined

        const reduceMotion =
            window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

        let W = 1
        let H = 1
        let LW = 1
        let LH = 1
        let dpr = 1
        let rafId = 0
        let lastTime = performance.now()
        let time = 0

        // Pointer, ripple, dial-angle & blinking shutter state
        const ptr = { x: -999, y: -999, tx: -999, ty: -999, active: false }
        const ripple = { x: 0, y: 0, r: -1, amp: 0 }
        const dial = { angle: 0, target: 0 }
        const shutter = { timer: 2.2, progress: 0 } // progress: 0 = open, 1 = fully closed blink

        // Origami bird state (chases pointer smoothly, perches/orbits near lens corner when idle)
        const bird = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            angle: -0.6,
            flap: 0,
        }

        const getPerchPoint = () => {
            const lr = lensFrameRef.current?.getBoundingClientRect()
            const sr = section.getBoundingClientRect()
            if (lr && lr.width > 0) {
                return {
                    x: lr.left - sr.left + lr.width * 0.04,
                    y: lr.top - sr.top + lr.height * 0.14,
                }
            }
            return { x: W * 0.44, y: H * 0.30 }
        }

        const resize = () => {
            const rect = section.getBoundingClientRect()
            dpr = Math.min(window.devicePixelRatio || 1, 2)
            W = Math.max(1, Math.round(rect.width))
            H = Math.max(1, Math.round(rect.height))

            bgCanvas.width = Math.round(W * dpr)
            bgCanvas.height = Math.round(H * dpr)
            bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

            birdCanvas.width = Math.round(W * dpr)
            birdCanvas.height = Math.round(H * dpr)
            birdCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

            const lRect = lensCanvas.getBoundingClientRect()
            LW = Math.max(1, Math.round(lRect.width))
            LH = Math.max(1, Math.round(lRect.height))
            lensCanvas.width = Math.round(LW * dpr)
            lensCanvas.height = Math.round(LH * dpr)
            lensCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

            if (bird.x === 0 && bird.y === 0) {
                const p = getPerchPoint()
                bird.x = p.x
                bird.y = p.y
            }
        }

        const drawBgDots = () => {
            bgCtx.clearRect(0, 0, W, H)

            const step = W < 600 ? 18 : 22
            const cols = Math.ceil(W / step) + 1
            const rows = Math.ceil(H / step) + 1
            const spotR = W < 600 ? 130 : 185

            // Subtle ambient drift spotlight when idle (matches upper-right spotlight in ref)
            const hasCursor = ptr.active
            const sx = hasCursor ? ptr.x : W * (0.74 + Math.sin(time * 0.32) * 0.05)
            const sy = hasCursor ? ptr.y : H * (0.16 + Math.cos(time * 0.28) * 0.08)

            for (let row = 0; row < rows; row++) {
                const y = row * step + step * 0.5
                for (let col = 0; col < cols; col++) {
                    const x = col * step + step * 0.5
                    const dx = x - sx
                    const dy = y - sy
                    const dist = Math.hypot(dx, dy)

                    let intensity = Math.max(0, 1 - dist / spotR)
                    intensity = intensity * intensity * (3 - 2 * intensity)

                    // Optional subtle secondary opposite glow on idle
                    if (!hasCursor) {
                        const dx2 = x - W * (0.16 + Math.cos(time * 0.25) * 0.04)
                        const dy2 = y - H * (0.38 + Math.sin(time * 0.3) * 0.12)
                        const d2 = Math.hypot(dx2, dy2)
                        const i2 = Math.max(0, 1 - d2 / (spotR * 0.8))
                        intensity = Math.max(intensity, i2 * i2 * 0.65)
                    }

                    // Click ripple boost
                    if (ripple.amp > 0.01) {
                        const dr = Math.hypot(x - ripple.x, y - ripple.y)
                        const ring = Math.exp(-Math.pow((dr - ripple.r) / 42, 2)) * ripple.amp
                        intensity = Math.min(1, intensity + ring * 0.9)
                    }

                    const baseR = 2.0
                    if (intensity < 0.02) {
                        bgCtx.fillStyle = 'rgba(108, 68, 152, 0.22)'
                        bgCtx.beginPath()
                        bgCtx.arc(x, y, baseR, 0, Math.PI * 2)
                        bgCtx.fill()
                    } else {
                        const r = baseR + intensity * (step * 0.36)
                        const [cr, cg, cb] = sampleDotColor(1 - intensity)
                        const alpha = 0.26 + intensity * 0.72
                        bgCtx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`
                        bgCtx.beginPath()
                        bgCtx.arc(x, y, r, 0, Math.PI * 2)
                        bgCtx.fill()
                    }
                }
            }
        }

        const drawLens = (dt) => {
            lensCtx.clearRect(0, 0, LW, LH)
            const cx = LW * 0.5
            const cy = LH * 0.5
            const maxR = Math.min(LW, LH) * 0.5

            // Offset iris dot highlight & dial angle toward pointer (dial follows arrow, no endless spin)
            const sr = section.getBoundingClientRect()
            const lr = lensCanvas.getBoundingClientRect()
            let lx = cx + maxR * 0.14
            let ly = cy - maxR * 0.14
            if (ptr.active && lr.width > 0) {
                const targetDx = ptr.x - (lr.left - sr.left + cx)
                const targetDy = ptr.y - (lr.top - sr.top + cy)
                const len = Math.hypot(targetDx, targetDy) || 1
                const shift = Math.min(maxR * 0.28, len * 0.06)
                lx = cx + (targetDx / len) * shift
                ly = cy + (targetDy / len) * shift
                dial.target = Math.atan2(targetDy, targetDx) + Math.PI * 0.5
            } else {
                lx = cx + Math.sin(time * 0.8) * maxR * 0.10 + maxR * 0.06
                ly = cy + Math.cos(time * 0.65) * maxR * 0.08 - maxR * 0.08
                dial.target = 0
            }

            // Smooth shortest-angle rotation for the dial ring
            if (!reduceMotion) {
                let dAng = dial.target - dial.angle
                while (dAng > Math.PI) dAng -= Math.PI * 2
                while (dAng < -Math.PI) dAng += Math.PI * 2
                dial.angle += dAng * (1 - Math.exp(-dt * 8))
            }
            if (dialRef.current) {
                dialRef.current.style.transform = `rotate(${((dial.angle * 180) / Math.PI).toFixed(2)}deg)`
            }

            // Periodic camera shutter blink (closes briskly & snaps back open)
            if (!reduceMotion) {
                shutter.timer -= dt
                if (shutter.timer <= 0) {
                    const blinkDur = 0.28
                    const p = -shutter.timer / blinkDur
                    if (p <= 0.5) {
                        shutter.progress = Math.sin((p / 0.5) * Math.PI * 0.5)
                    } else if (p <= 1.0) {
                        shutter.progress = Math.cos(((p - 0.5) / 0.5) * Math.PI * 0.5)
                    } else {
                        shutter.progress = 0
                        shutter.timer = 2.6 + Math.random() * 1.4
                    }
                } else {
                    shutter.progress = 0
                }
            } else {
                shutter.progress = 0
            }

            // Clipped inner octagon halftone dot screen
            lensCtx.save()
            lensCtx.beginPath()
            const octR = maxR * 0.58
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2 + Math.PI / 8
                const px = cx + Math.cos(a) * octR
                const py = cy + Math.sin(a) * octR
                if (i === 0) lensCtx.moveTo(px, py)
                else lensCtx.lineTo(px, py)
            }
            lensCtx.closePath()
            lensCtx.clip()

            const step = Math.max(6.5, LW / 13)
            for (let y = step * 0.5; y < LH; y += step) {
                for (let x = step * 0.5; x < LW; x += step) {
                    const d = Math.hypot(x - lx, y - ly)
                    let k = Math.max(0, 1 - d / (maxR * 0.85))
                    k = k * k * (3 - 2 * k)
                    const r = 1.4 + k * (step * 0.34)
                    if (k > 0.52) {
                        lensCtx.fillStyle = `rgba(255, 240, 224, ${(0.72 + k * 0.28).toFixed(2)})`
                    } else if (k > 0.24) {
                        lensCtx.fillStyle = `rgba(239, 15, 126, ${(0.52 + k * 0.45).toFixed(2)})`
                    } else {
                        lensCtx.fillStyle = `rgba(116, 48, 178, ${(0.45 + k * 0.4).toFixed(2)})`
                    }
                    lensCtx.beginPath()
                    lensCtx.arc(x, y, r, 0, Math.PI * 2)
                    lensCtx.fill()
                }
            }
            lensCtx.restore()

            // Animated 6-blade mechanical iris shutter closing straight inward (no rotation)
            const close = shutter.progress
            const innerR = maxR * (0.72 - close * 0.70)
            const bladeRot = 0
            lensCtx.save()
            for (let i = 0; i < 6; i++) {
                const a1 = (i / 6) * Math.PI * 2 + bladeRot
                const a2 = a1 + Math.PI * 0.58
                const a3 = a1 + 1.05
                lensCtx.fillStyle = i % 2 === 0 ? 'rgba(18, 10, 34, 0.94)' : 'rgba(28, 16, 52, 0.92)'
                lensCtx.strokeStyle = 'rgba(255, 233, 207, 0.18)'
                lensCtx.lineWidth = 1.2
                lensCtx.beginPath()
                lensCtx.moveTo(cx + Math.cos(a1) * maxR * 1.15, cy + Math.sin(a1) * maxR * 1.15)
                lensCtx.lineTo(cx + Math.cos(a2) * maxR * 1.15, cy + Math.sin(a2) * maxR * 1.15)
                lensCtx.lineTo(cx + Math.cos(a3) * innerR, cy + Math.sin(a3) * innerR)
                lensCtx.lineTo(cx + Math.cos(a1 + 0.12) * innerR, cy + Math.sin(a1 + 0.12) * innerR)
                lensCtx.closePath()
                lensCtx.fill()
                lensCtx.stroke()
            }
            lensCtx.restore()

            // Crisp curved top-left glass reflection arc
            lensCtx.save()
            lensCtx.strokeStyle = 'rgba(255, 245, 232, 0.92)'
            lensCtx.lineWidth = Math.max(2.5, maxR * 0.085)
            lensCtx.lineCap = 'round'
            lensCtx.beginPath()
            lensCtx.arc(cx, cy, maxR * 0.62, Math.PI * 1.06, Math.PI * 1.42)
            lensCtx.stroke()
            lensCtx.restore()

            // Crisp lower-right circular lens glint dot
            lensCtx.fillStyle = 'rgba(255, 240, 224, 0.92)'
            lensCtx.beginPath()
            lensCtx.arc(cx + maxR * 0.46, cy + maxR * 0.42, Math.max(2.5, maxR * 0.095), 0, Math.PI * 2)
            lensCtx.fill()
        }

        const drawOrigamiBird = (dt) => {
            birdCtx.clearRect(0, 0, W, H)

            const perch = getPerchPoint()
            const target = ptr.active
                ? { x: ptr.x + 18, y: ptr.y - 16 }
                : { x: perch.x + Math.sin(time * 0.9) * 14, y: perch.y + Math.cos(time * 1.1) * 10 }

            const dx = target.x - bird.x
            const dy = target.y - bird.y
            const dist = Math.hypot(dx, dy)

            if (!reduceMotion) {
                const follow = 1 - Math.exp(-dt * (ptr.active ? 3.2 : 1.6))
                bird.vx = dx * follow * 6
                bird.vy = dy * follow * 6
                bird.x += dx * follow
                bird.y += dy * follow

                if (dist > 8) {
                    const desiredAngle = Math.atan2(dy, dx) + Math.PI * 0.5
                    let diff = desiredAngle - bird.angle
                    while (diff > Math.PI) diff -= Math.PI * 2
                    while (diff < -Math.PI) diff += Math.PI * 2
                    bird.angle += diff * (1 - Math.exp(-dt * 6))
                } else {
                    const restAngle = -0.55 + Math.sin(time * 1.4) * 0.08
                    let diff = restAngle - bird.angle
                    while (diff > Math.PI) diff -= Math.PI * 2
                    while (diff < -Math.PI) diff += Math.PI * 2
                    bird.angle += diff * (1 - Math.exp(-dt * 3))
                }

                const flapSpeed = dist > 20 ? 11.5 : 4.2
                bird.flap += dt * flapSpeed
            } else {
                bird.x = perch.x
                bird.y = perch.y
                bird.angle = -0.55
            }

            const wingScale = 0.72 + Math.sin(bird.flap) * (dist > 20 ? 0.36 : 0.16)
            const s = W < 600 ? 15 : 22

            birdCtx.save()
            birdCtx.translate(bird.x, bird.y)
            birdCtx.rotate(bird.angle)

            // Soft warm glow beneath bird
            birdCtx.shadowColor = 'rgba(255, 120, 30, 0.5)'
            birdCtx.shadowBlur = 14

            // Left origami wing (gold -> orange)
            birdCtx.fillStyle = '#ffa31a'
            birdCtx.beginPath()
            birdCtx.moveTo(0, -s * 0.9)
            birdCtx.lineTo(-s * 1.25 * wingScale, s * 0.1)
            birdCtx.lineTo(-s * 0.28, s * 0.35)
            birdCtx.closePath()
            birdCtx.fill()

            // Right origami wing (coral -> hot pink)
            birdCtx.fillStyle = '#ff5436'
            birdCtx.beginPath()
            birdCtx.moveTo(0, -s * 0.9)
            birdCtx.lineTo(s * 1.25 * wingScale, s * 0.1)
            birdCtx.lineTo(s * 0.28, s * 0.35)
            birdCtx.closePath()
            birdCtx.fill()

            // Bright left spine crest
            birdCtx.fillStyle = '#ffe082'
            birdCtx.beginPath()
            birdCtx.moveTo(0, -s * 1.15)
            birdCtx.lineTo(-s * 0.34, s * 0.2)
            birdCtx.lineTo(0, s * 0.1)
            birdCtx.closePath()
            birdCtx.fill()

            // Shaded right spine crest
            birdCtx.fillStyle = '#ef0f7e'
            birdCtx.beginPath()
            birdCtx.moveTo(0, -s * 1.15)
            birdCtx.lineTo(s * 0.34, s * 0.2)
            birdCtx.lineTo(0, s * 0.1)
            birdCtx.closePath()
            birdCtx.fill()

            // Tail facets
            birdCtx.fillStyle = '#d91656'
            birdCtx.beginPath()
            birdCtx.moveTo(0, s * 0.05)
            birdCtx.lineTo(-s * 0.38, s * 0.92)
            birdCtx.lineTo(0, s * 0.56)
            birdCtx.closePath()
            birdCtx.fill()

            birdCtx.fillStyle = '#ff9914'
            birdCtx.beginPath()
            birdCtx.moveTo(0, s * 0.05)
            birdCtx.lineTo(s * 0.38, s * 0.92)
            birdCtx.lineTo(0, s * 0.56)
            birdCtx.closePath()
            birdCtx.fill()

            birdCtx.restore()
        }

        const frame = (now) => {
            const dt = clamp((now - lastTime) / 1000, 0.001, 0.05)
            lastTime = now
            if (!reduceMotion) time += dt

            if (ptr.active) {
                const pl = 1 - Math.exp(-dt * 12)
                ptr.x += (ptr.tx - ptr.x) * pl
                ptr.y += (ptr.ty - ptr.y) * pl
            }

            if (ripple.amp > 0.01) {
                ripple.r += dt * 420
                ripple.amp *= Math.exp(-dt * 2.4)
            } else {
                ripple.amp = 0
            }

            drawBgDots()
            drawLens(dt)
            drawOrigamiBird(dt)

            if (!reduceMotion) {
                rafId = requestAnimationFrame(frame)
            }
        }

        const onPointerMove = (e) => {
            const rect = section.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            if (!ptr.active) {
                ptr.x = x
                ptr.y = y
            }
            ptr.tx = x
            ptr.ty = y
            ptr.active = true
        }

        const onPointerLeave = () => {
            ptr.active = false
        }

        const onClick = (e) => {
            if (e.target.closest('a, button')) return
            const rect = section.getBoundingClientRect()
            ripple.x = e.clientX - rect.left
            ripple.y = e.clientY - rect.top
            ripple.r = 12
            ripple.amp = 1.0
            shutter.timer = 0 // trigger instant camera blink on click!
        }

        section.addEventListener('pointermove', onPointerMove, { passive: true })
        section.addEventListener('pointerleave', onPointerLeave, { passive: true })
        section.addEventListener('click', onClick)

        const ro = new ResizeObserver(() => {
            resize()
            if (reduceMotion) frame(performance.now())
        })
        ro.observe(section)

        resize()
        frame(performance.now())
        if (!reduceMotion) {
            rafId = requestAnimationFrame(frame)
        }

        return () => {
            cancelAnimationFrame(rafId)
            ro.disconnect()
            section.removeEventListener('pointermove', onPointerMove)
            section.removeEventListener('pointerleave', onPointerLeave)
            section.removeEventListener('click', onClick)
        }
    }, [])

    return (
        <>
            <Head>
                <title>404 — Page Not Found | Anwesha 2027</title>
                <meta name="description" content="This page isn't here — Anwesha 2027, IIT Patna." />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>

            <main ref={sectionRef} className={styles.page} aria-label="404 Page Not Found">
                <canvas ref={bgCanvasRef} className={styles.bgCanvas} aria-hidden="true" />
                <canvas ref={birdCanvasRef} className={styles.birdCanvas} aria-hidden="true" />

                <div className={styles.center}>
                    <div className={styles.codeRow} aria-label="404">
                        <span className={styles.digit} aria-hidden="true">
                            4
                        </span>

                        <div ref={lensFrameRef} className={styles.lensFrame} aria-hidden="true">
                            <div className={styles.lensRingOuter}>
                                <div ref={dialRef} className={styles.lensDial}>
                                    <div className={styles.lensTicks} />
                                    <div className={styles.lensCardinal} />
                                </div>
                                <div className={styles.lensCore}>
                                    <canvas ref={lensCanvasRef} className={styles.lensCanvas} />
                                    <div className={styles.lensGlare} />
                                </div>
                            </div>
                        </div>

                        <span className={styles.digit} aria-hidden="true">
                            4
                        </span>
                    </div>

                    <h1 className={styles.heading}>This page isn&apos;t here</h1>
                    <p className={styles.subtext}>We&apos;ve looked, and we can&apos;t find it either.</p>

                    <div className={styles.actions}>
                        <Link href="/" className={styles.btnPrimary}>
                            Go home
                        </Link>
                        <Link href="/anweshapass" className={styles.btnSecondary}>
                            Get passes
                        </Link>
                    </div>
                </div>
            </main>
        </>
    )
}
