import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'

/**
 * Plays a GSAP entrance once, when the section scrolls into view. `build(tl, section)` fills the
 * timeline and may add its own ScrollTriggers. Without motion or observers nothing is hidden.
 */
export default function useStageIn(sectionRef, build, ready = true) {
    const buildRef = useRef(build)
    buildRef.current = build

    useEffect(() => {
        const section = sectionRef.current
        if (!ready || !section || !('IntersectionObserver' in window)) return undefined
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
        gsap.registerPlugin(ScrollTrigger)

        let observer
        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.7 } })
            buildRef.current(tl, section)
            observer = new IntersectionObserver(
                ([entry]) => {
                    if (!entry.isIntersecting) return
                    tl.play()
                    observer.disconnect()
                },
                { threshold: 0.1 }
            )
            observer.observe(section)
        }, section)

        return () => {
            observer?.disconnect()
            ctx.revert()
        }
    }, [sectionRef, ready])
}
