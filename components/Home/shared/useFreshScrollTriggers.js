import { useEffect } from 'react'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'

/**
 * Sections fed by the API change height after they load, which would leave scroll-linked
 * animations below them measuring from old positions. Re-measure once the page settles.
 */
export default function useFreshScrollTriggers() {
    useEffect(() => {
        let height = document.body.offsetHeight
        let timer
        const observer = new ResizeObserver(() => {
            const next = document.body.offsetHeight
            if (Math.abs(next - height) < 2) return
            height = next
            clearTimeout(timer)
            timer = setTimeout(() => ScrollTrigger.refresh(), 150)
        })
        observer.observe(document.body)
        return () => {
            clearTimeout(timer)
            observer.disconnect()
        }
    }, [])
}
