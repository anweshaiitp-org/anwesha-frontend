import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'

/**
 * As each homepage section scrolls in it fades up and opens out from a rounded, inset frame
 * to full width, tied to the scroll position. Only clip-path and opacity change, so nothing
 * moves in the layout and the sections' own scroll animations keep their measurements.
 */
export default function useSectionReveal(containerRef) {
    useEffect(() => {
        const container = containerRef.current
        if (!container) return undefined
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
        gsap.registerPlugin(ScrollTrigger)

        const narrow = window.matchMedia('(max-width: 640px)').matches
        const inset = narrow ? { top: 28, side: 12, round: 22 } : { top: 64, side: 48, round: 36 }

        const triggers = []
        // Every section after the hero; sections that render nothing are simply absent.
        const sections = Array.from(container.querySelectorAll(':scope > section')).slice(1)

        sections.forEach((section) => {
            const apply = (p) => {
                if (p >= 0.999) {
                    section.style.clipPath = ''
                    section.style.opacity = ''
                    return
                }
                const k = 1 - p
                section.style.clipPath = `inset(${(inset.top * k).toFixed(1)}px ${(inset.side * k).toFixed(1)}px 0px ${(inset.side * k).toFixed(1)}px round ${(inset.round * k).toFixed(1)}px)`
                section.style.opacity = (0.35 + 0.65 * p).toFixed(3)
            }
            triggers.push(
                ScrollTrigger.create({
                    trigger: section,
                    start: 'top bottom',
                    end: 'top 45%',
                    onUpdate: (self) => apply(gsap.parseEase('power2.out')(self.progress)),
                    onRefresh: (self) => apply(gsap.parseEase('power2.out')(self.progress)),
                })
            )
        })

        return () => {
            triggers.forEach((t) => t.kill())
            sections.forEach((s) => {
                s.style.clipPath = ''
                s.style.opacity = ''
            })
        }
    }, [containerRef])
}
