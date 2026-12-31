import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import styles from './ThemeSoon.module.css'

// Same condition as the stylesheet: here the section is one plain, still banner.
const STILL = '(prefers-reduced-motion: reduce), (max-height: 540px)'

/**
 * Stands in for ThemeSection until the theme is revealed. The section is taller than the screen
 * and its stage sticks: gold blocks drift about, then lock together into the banner. Without
 * WebGL2 or with reduced motion the banner is simply there.
 * On reveal day, import and render ThemeSection in pages/index.js again.
 */
export default function ThemeSoon() {
    const sectionRef = useRef(null)
    const canvasRef = useRef(null)
    const haloRef = useRef(null)
    const bannerRef = useRef(null)
    const [still, setStill] = useState(false)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        const query = window.matchMedia(STILL)
        const update = () => setStill(query.matches)
        update()
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
    }, [])

    useEffect(() => {
        if (still || failed || window.matchMedia(STILL).matches) return undefined
        gsap.registerPlugin(ScrollTrigger)
        const section = sectionRef.current
        const canvas = canvasRef.current
        const halo = haloRef.current
        const banner = bannerRef.current
        let cancelled = false
        let scene = null
        let timeline = null
        let visible = false

        const start = (created) => {
            if (cancelled) {
                created?.destroy()
                return
            }
            if (!created) {
                setFailed(true)
                return
            }
            scene = created
            scene.onLost = () => setFailed(true)
            timeline = gsap
                .timeline({
                    defaults: { ease: 'none' },
                    scrollTrigger: { trigger: section, start: 'top 85%', end: 'bottom bottom', scrub: 0.6 },
                })
                .fromTo(scene.state, { progress: 0 }, { progress: 1, duration: 0.6 }, 0.24)
                .fromTo(halo, { opacity: 0.25, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.6 }, 0.24)
                // The real heading takes over from the finished wall
                .fromTo(banner, { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.84)
                .to(halo, { scale: 1.3, duration: 0.05, ease: 'power2.out' }, 0.84)
                .to(halo, { scale: 1, duration: 0.07 }, 0.89)
                .to({}, { duration: 0.001 }, 0.999)
        }

        // Fetch the 3D code one screen early, and draw only while the canvas is in view.
        const loader = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return
                loader.disconnect()
                import('./bannerScene')
                    .then(({ createBannerScene }) => (cancelled ? null : createBannerScene(canvas, banner)))
                    .then(start)
                    .catch((err) => {
                        console.error(err)
                        if (!cancelled) setFailed(true)
                    })
            },
            { rootMargin: '100% 0px' }
        )
        loader.observe(section)
        const viewer = new IntersectionObserver((entries) => {
            visible = entries[entries.length - 1].isIntersecting
        })
        viewer.observe(canvas)

        const tick = (_, deltaMs) => {
            if (visible) scene?.tick(deltaMs / 1000)
        }
        gsap.ticker.add(tick)

        const onMove = (e) => {
            if (e.pointerType !== 'mouse') return
            const r = canvas.getBoundingClientRect()
            scene?.point(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
        }
        const onLeave = () => scene?.point(0, 0)
        section.addEventListener('pointermove', onMove, { passive: true })
        section.addEventListener('pointerleave', onLeave)

        return () => {
            cancelled = true
            timeline?.scrollTrigger?.kill()
            timeline?.kill()
            gsap.set([halo, banner], { clearProps: 'all' })
            gsap.ticker.remove(tick)
            loader.disconnect()
            viewer.disconnect()
            section.removeEventListener('pointermove', onMove)
            section.removeEventListener('pointerleave', onLeave)
            scene?.destroy()
        }
    }, [still, failed])

    return (
        <section ref={sectionRef} id="theme" className={styles.section} data-failed={failed || undefined} aria-labelledby="theme-heading">
            <div className={styles.stage}>
                <div ref={haloRef} className={styles.halo} aria-hidden="true" />
                <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
                <h2 ref={bannerRef} id="theme-heading" className={styles.banner}>
                    <span>Theme coming soon</span>
                </h2>
            </div>
        </section>
    )
}
