import { useEffect } from 'react'

const whenIdle = (run) => {
    if (window.requestIdleCallback) {
        const id = window.requestIdleCallback(run, { timeout: 1500 })
        return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(run, 300)
    return () => clearTimeout(id)
}

const setUp = (root, gsap, { phone }) => {
    const all = (query) => Array.from(root.querySelectorAll(query))
    const below = (el) => el.getBoundingClientRect().top > window.innerHeight
    const k = phone ? 0.5 : 1

    // Sun, hills and bird move at different speeds while the top part scrolls away
    const hero = root.querySelector('[data-hero]')
    all('[data-depth]').forEach((el) =>
        gsap.to(el, {
            y: Number(el.dataset.depth) * k,
            ease: 'none',
            scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6,
            },
        })
    )
    all('[data-drift]').forEach((el) =>
        gsap.fromTo(
            el,
            { y: 26 * k },
            {
                y: -10 * k,
                ease: 'none',
                scrollTrigger: {
                    trigger: el.parentNode,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.6,
                },
            }
        )
    )
    // Only what is still below the screen moves, so nothing jumps while someone reads
    all('[data-tilt]')
        .filter(below)
        .forEach((el) =>
            gsap.from(el, {
                rotationX: 16 * k,
                y: 40 * k,
                transformPerspective: 1100,
                transformOrigin: '50% 100%',
                ease: 'none',
                scrollTrigger: {
                    trigger: el,
                    start: 'top bottom',
                    end: 'top 55%',
                    scrub: 0.6,
                },
            })
        )
    all('[data-rise]')
        .filter(below)
        .forEach((box) =>
            gsap.from(box.children, {
                y: 44 * k,
                duration: 0.9,
                ease: 'power3.out',
                stagger: 0.07,
                clearProps: 'transform',
                scrollTrigger: { trigger: box, start: 'top 88%', once: true },
            })
        )
}

/**
 * Parallax and sections that settle while scrolling. GSAP is loaded after the page is ready, and never for people who
 * asked for less motion. Nothing is hidden before it moves, so the page is complete without it.
 *
 * data-hero: the top part. data-depth: how far a layer moves in it. data-drift, data-tilt, data-rise: see above.
 */
export default function useScrollMotion(rootRef, key) {
    useEffect(() => {
        const root = rootRef.current
        if (
            !root ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return undefined

        let gone = false
        let stop = () => {}
        const cancel = whenIdle(async () => {
            const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
                import('gsap'),
                import('gsap/dist/ScrollTrigger'),
            ]).catch(() => [{}, {}])
            if (gone || !gsap) return
            gsap.registerPlugin(ScrollTrigger)
            const media = gsap.matchMedia()
            media.add(
                {
                    calm: '(prefers-reduced-motion: reduce)',
                    phone: '(max-width: 940px)',
                    wide: '(min-width: 941px)',
                },
                ({ conditions }) => {
                    if (!conditions.calm) setUp(root, gsap, conditions)
                }
            )
            // Data that arrives later changes the height of the page
            let timer = 0
            let height = root.offsetHeight
            const watcher = new ResizeObserver(() => {
                if (root.offsetHeight === height) return
                height = root.offsetHeight
                clearTimeout(timer)
                timer = setTimeout(() => ScrollTrigger.refresh(), 200)
            })
            watcher.observe(root)
            stop = () => {
                clearTimeout(timer)
                watcher.disconnect()
                media.revert()
            }
        })
        return () => {
            gone = true
            cancel()
            stop()
        }
    }, [rootRef, key])
}
