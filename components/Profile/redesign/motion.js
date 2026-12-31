export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))

/** Runs step(seconds) every frame until it returns false. wake() starts it again. */
export function createLoop(step) {
    let frame = 0
    let last = 0
    const tick = (now) => {
        const seconds = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
        last = now
        frame = step(seconds) ? requestAnimationFrame(tick) : 0
    }
    return {
        wake() {
            if (frame) return
            last = performance.now()
            frame = requestAnimationFrame(tick)
        },
        stop() {
            cancelAnimationFrame(frame)
            frame = 0
        },
    }
}
