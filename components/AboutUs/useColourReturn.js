import { useEffect } from 'react'
import { createLoop, prefersStill } from '../Profile/redesign/motion'

const limit = (value) => Math.max(0, Math.min(1, value))

/**
 * Brings colour back into the grey artwork as the reader scrolls. Every [data-tint] gets `--p`, from 0 (grey) to
 * 1 (full colour), and every [data-strip] gets `--slide`, how far it has crossed the screen.
 */
export function useColourReturn(rootRef) {
    useEffect(() => {
        const root = rootRef.current
        const tints = [...root.querySelectorAll('[data-tint]')].map((el) => ({ el, now: 0 }))
        const strips = [...root.querySelectorAll('[data-strip]')].map((el) => ({ el, now: null }))

        if (prefersStill()) {
            tints.forEach(({ el }) => el.style.setProperty('--p', 1))
            return
        }

        const loop = createLoop((seconds) => {
            const height = window.innerHeight
            const ease = Math.min(1, seconds * 5)
            let moving = false
            const follow = (item, target, name) => {
                item.now = item.now === null ? target : item.now + (target - item.now) * ease
                if (Math.abs(target - item.now) > 0.002) moving = true
                else item.now = target
                item.el.style.setProperty(name, item.now.toFixed(4))
            }
            tints.forEach((item) => {
                const { top, height: size } = item.el.getBoundingClientRect()
                const target =
                    item.el.dataset.tint === 'hero'
                        ? 0.42 + limit(-(top - 70) / (size * 0.45)) * 0.58
                        : limit((height * 0.9 - top) / (height * 0.55))
                follow(item, target, '--p')
            })
            strips.forEach((item) => {
                const { top, height: size } = item.el.getBoundingClientRect()
                follow(item, limit((height - top) / (height + size)), '--slide')
            })
            return moving
        })

        loop.wake()
        window.addEventListener('scroll', loop.wake, { passive: true })
        window.addEventListener('resize', loop.wake)
        return () => {
            loop.stop()
            window.removeEventListener('scroll', loop.wake)
            window.removeEventListener('resize', loop.wake)
        }
    }, [rootRef])
}
