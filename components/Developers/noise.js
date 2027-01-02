export const clamp = (value, low = 0, high = 1) =>
    Math.min(high, Math.max(low, value))

export const lerp = (from, to, t) => from + (to - from) * t

/** A fixed "random" number from 0 to 1 for three whole numbers, the same in every browser. */
export function hash(x, y, seed) {
    let n =
        Math.imul(x + 1, 374761393) ^
        Math.imul(y + 1, 668265263) ^
        Math.imul(seed + 1, 1274126177)
    n = Math.imul(n ^ (n >>> 13), 1103515245)
    n = Math.imul(n ^ (n >>> 16), 2246822519)
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}

/** Smooth noise from 0 to 1. */
export function noise(x, y, seed) {
    const i = Math.floor(x)
    const j = Math.floor(y)
    const f = x - i
    const g = y - j
    const u = f * f * (3 - 2 * f)
    const v = g * g * (3 - 2 * g)
    return lerp(
        lerp(hash(i, j, seed), hash(i + 1, j, seed), u),
        lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u),
        v
    )
}
