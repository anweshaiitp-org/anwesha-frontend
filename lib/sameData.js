import { useCallback, useLayoutEffect, useEffect, useRef } from 'react'

/** The old object when both hold the same data, so that a refresh without news draws nothing again. */
export const keepSame = (old, next) => (old === next || JSON.stringify(old) === JSON.stringify(next) ? old : next)

const signedUntil = (url) => {
    const [, year, month, day, hour, minute, second] =
        /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(url.searchParams.get('X-Amz-Date') || '') || []
    const seconds = Number(url.searchParams.get('X-Amz-Expires'))
    return year && seconds ? Date.UTC(year, month - 1, day, hour, minute, second) + seconds * 1000 : 0
}

/**
 * The server signs the link of a private picture again in every answer. The old link is kept while it still works for
 * two more minutes, or the browser would download the same picture again on every refresh.
 */
export const keepSignedLink = (old, next) => {
    if (!old || !next || old === next) return next
    try {
        const [before, after] = [new URL(old), new URL(next)]
        const samePicture = before.origin === after.origin && before.pathname === after.pathname
        return samePicture && signedUntil(before) - Date.now() > 120000 ? old : next
    } catch {
        return next
    }
}

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** A function that never changes but always runs the newest version, so a memo component can receive it. */
export function useStable(fn) {
    const latest = useRef(fn)
    useBeforePaint(() => {
        latest.current = fn
    })
    return useCallback((...args) => latest.current(...args), [])
}
