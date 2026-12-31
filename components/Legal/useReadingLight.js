import { useEffect, useState } from 'react'
import { createLoop, prefersStill } from '../Profile/redesign/motion'

/**
 * Follows the reader. Text blocks and sections get `--y`, the distance from their top to the reading line,
 * and blocks also `--lit` (0 to 1), how close they are to it. The stylesheet lights whatever is near. Returns the id of the section being read.
 */
export function useReadingLight(rootRef, firstId) {
    const [activeId, setActiveId] = useState(firstId)

    useEffect(() => {
        const root = rootRef.current
        const article = root.querySelector('[data-article]')
        const sections = [...article.querySelectorAll('[data-section]')]
        const blocks = [...article.querySelectorAll('[data-body] p, [data-body] li, [data-body] td')]
        const still = prefersStill()
        let eased = window.scrollY

        const draw = () => {
            const height = window.innerHeight
            const lag = window.scrollY - eased
            // The end of the page cannot scroll up to the reading line, so there the line comes down to it.
            const left = document.documentElement.scrollHeight - height - window.scrollY
            const line = height * (0.38 + 0.4 * Math.max(0, 1 - left / (height * 0.35)))

            const box = article.getBoundingClientRect()
            const read = Math.max(0, Math.min(1, (line - box.top) / box.height))
            root.style.setProperty('--read', left < 2 ? 1 : read.toFixed(4))
            root.toggleAttribute('data-scrolled', window.scrollY > 420)

            let current = sections[0]
            sections.forEach((section) => {
                const { top, bottom } = section.getBoundingClientRect()
                if (top <= line) current = section
                section.toggleAttribute('data-read', bottom < line)
                if (!still && bottom > -300 && top < height + 300) {
                    section.style.setProperty('--y', `${(line - top + lag).toFixed(1)}px`)
                }
            })
            setActiveId(current.id)
            if (still) return
            blocks.forEach((block) => {
                const { top, bottom } = block.getBoundingClientRect()
                if (bottom < -300 || top > height + 300) return
                // Clamped, so blocks out of the light keep the same value and are not repainted.
                const y = Math.max(-140, Math.min(line - top + lag, bottom - top + 140))
                // Nothing is lit until the reader starts to scroll.
                const started = Math.min(1, (window.scrollY - lag) / 140)
                const away = Math.max(0, -y, y - (bottom - top))
                const spot = started > 0 ? y - (1 - started) * 400 : -9999
                block.style.setProperty('--y', `${spot.toFixed(1)}px`)
                block.style.setProperty('--lit', (Math.max(0, 1 - away / 110) * Math.max(0, started)).toFixed(2))
            })
        }

        const loop = createLoop((seconds) => {
            eased += (window.scrollY - eased) * Math.min(1, seconds * 11)
            const moving = Math.abs(window.scrollY - eased) > 0.4
            if (!moving) eased = window.scrollY
            draw()
            return moving
        })
        const update = () => (still ? draw() : loop.wake())

        const arrivals = new IntersectionObserver(
            (entries) =>
                entries.forEach(({ target, isIntersecting }) => {
                    if (!isIntersecting) return
                    target.dataset.seen = 'true'
                    arrivals.unobserve(target)
                }),
            { rootMargin: '0px 0px -8% 0px' }
        )
        if (!still) {
            root.dataset.light = 'on'
            sections.forEach((section) => arrivals.observe(section))
        }
        draw()
        window.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        return () => {
            loop.stop()
            arrivals.disconnect()
            delete root.dataset.light
            window.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
        }
    }, [rootRef])

    return activeId
}
