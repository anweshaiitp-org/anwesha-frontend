import React, { useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger'
import { ChevronDown, LogOut, Ticket, User, UserPlus } from 'lucide-react'
import { useFestCatalog } from '../../../lib/useFestCatalog'
import { AuthContext } from '../../authContext'
import { createHeroScene } from './heroScene'
import styles from './HeroSection.module.css'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const COLLAGE_COLOR = '/home27/hero/festival-collage-color-md.webp'
const COLLAGE_BASE = '/home27/hero/festival-collage-base-md.webp'
// Clean backgrounds (no ribbon, girl or bird) and the cutouts that move over them.
// Backgrounds come 1920 wide (md) and 2880 wide (hd); hd only where the scene draws enough pixels to use it. Phones show
// a narrow part of the picture, where the difference cannot be seen, so they get the lighter one.
const layersFor = ({ clientWidth, clientHeight }) => {
    const drawn = Math.max(clientWidth, (clientHeight * 16) / 9) * Math.min(window.devicePixelRatio || 1, 1.5)
    const size = drawn > 2000 && clientWidth > 768 ? 'hd' : 'md'
    return {
        colorSrc: `/home27/hero/bg-clean-color-${size}.webp`,
        baseSrc: `/home27/hero/bg-clean-base-${size}.webp`,
        birdSrc: '/home27/hero/layer-bird.webp',
        dancerSrc: '/home27/hero/layer-dancer.webp',
    }
}
// The still collage is on a phone's screen only until the scene starts, unless motion is reduced
const PHONE = '(max-width: 768px) and (prefers-reduced-motion: no-preference)'
const CAMERA = '/home27/hero/camera-cutout.webp'

/**
 * Anwesha 2027 hero, "Palingenesis": a grey world is photographed back into colour.
 *
 * The camera fires, its flash floods the collage with colour, the colour dries back to the
 * Figma composition, then a spark runs down the thread and wakes the origami bird, which
 * flies and paints as it goes. Visitors paint too: move, tap, or press the camera.
 *
 * The plain <img> collage underneath stays as the fallback for reduced motion, missing
 * WebGL2 and image errors, so the hero never depends on the scene to look right.
 */
export default function HeroSection() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const isAuth = Boolean(auth?.isAuth)
    const user = auth?.state?.user || null
    const reduceMotion = useReducedMotion()
    const { dateRange } = useFestCatalog()

    const sectionRef = useRef(null)
    const canvasRef = useRef(null)
    const cameraRef = useRef(null)
    const menuRef = useRef(null)
    const sceneRef = useRef(null)
    const [live, setLive] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)

    // Close profile dropdown on outside click or Escape.
    useEffect(() => {
        if (!menuOpen) return
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false)
            }
        }
        const handleKey = (e) => {
            if (e.key === 'Escape') setMenuOpen(false)
        }
        document.addEventListener('mousedown', handleClick)
        window.addEventListener('keydown', handleKey)
        return () => {
            document.removeEventListener('mousedown', handleClick)
            window.removeEventListener('keydown', handleKey)
        }
    }, [menuOpen])

    // Where the flash comes from: the camera lens, or the stage when the camera is hidden.
    const lensPoint = () => {
        const cam = cameraRef.current?.getBoundingClientRect()
        const box = sectionRef.current.getBoundingClientRect()
        if (cam?.width) {
            return [cam.left - box.left + cam.width * 0.79, cam.top - box.top + cam.height * 0.63]
        }
        return sceneRef.current.stagePoint()
    }

    // The scene, its input, and the entrance. GSAP's ticker drives both, so they share a clock.
    useEffect(() => {
        if (reduceMotion) return
        gsap.registerPlugin(ScrollTrigger)

        const section = sectionRef.current
        const cleanups = []
        let cancelled = false
        const listen = (target, type, fn) => {
            target.addEventListener(type, fn, { passive: true })
            cleanups.push(() => target.removeEventListener(type, fn))
        }

        const start = async () => {
            let scene = null
            try {
                scene = await createHeroScene(canvasRef.current, layersFor(section))
            } catch (err) {
                console.error(err)
            }
            if (!scene) return // The static collage is already on screen.
            if (cancelled) {
                scene.destroy()
                return
            }
            sceneRef.current = scene
            cleanups.push(() => {
                scene.destroy()
                sceneRef.current = null
            })
            scene.onLost = () => setLive(false)
            setLive(true)

            // Only draw while the hero is on screen.
            let visible = true
            const io = new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting
            })
            io.observe(section)
            const tick = (_, deltaMs) => {
                if (visible) scene.tick(deltaMs / 1000)
            }
            gsap.ticker.add(tick)
            cleanups.push(() => {
                io.disconnect()
                gsap.ticker.remove(tick)
            })

            const at = (e) => {
                const r = section.getBoundingClientRect()
                return [e.clientX - r.left, e.clientY - r.top]
            }
            listen(section, 'pointermove', (e) => scene.pointer(...at(e)))
            listen(section, 'pointerleave', () => scene.pointerEnd())
            listen(section, 'pointercancel', () => scene.pointerEnd())
            listen(section, 'pointerup', (e) => {
                if (e.pointerType !== 'mouse') scene.pointerEnd()
            })
            listen(section, 'click', (e) => {
                if (!e.target.closest('a, button, [role="menu"]')) scene.splash(...at(e))
            })

            // The camera is the nearest layer, so it slides against the artwork behind it.
            const camImg = cameraRef.current.querySelector('img')
            const camX = gsap.quickTo(camImg, 'x', { duration: 0.7, ease: 'power3.out' })
            const camY = gsap.quickTo(camImg, 'y', { duration: 0.7, ease: 'power3.out' })
            listen(section, 'pointermove', (e) => {
                if (e.pointerType !== 'mouse') return
                const [x, y] = at(e)
                camX((0.5 - x / section.clientWidth) * 22)
                camY((0.5 - y / section.clientHeight) * 12)
            })
            listen(section, 'pointerleave', () => {
                camX(0)
                camY(0)
            })
            cleanups.push(() => {
                gsap.killTweensOf(camImg)
                gsap.set(camImg, { clearProps: 'transform' })
            })

            const ctx = gsap.context(() => {
                // Entrance: wind the camera, fire, and let the flash reveal the controls.
                gsap.timeline()
                    .fromTo(
                        '[data-hero-camera]',
                        { yPercent: 60, rotation: -9, autoAlpha: 0 },
                        { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.7, ease: 'back.out(1.5)' }
                    )
                    .to('[data-hero-camera]', { scale: 0.95, duration: 0.14, ease: 'power2.in' })
                    .add(() => scene.flash(...lensPoint(), { first: true }))
                    .to('[data-hero-camera]', { scale: 1.07, rotation: -3, duration: 0.09, ease: 'power3.out' })
                    .to('[data-hero-camera]', { scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' })
                    .fromTo(
                        '[data-hero-cta]',
                        { clipPath: 'inset(0% 50% 0% 50% round 18px)', autoAlpha: 0 },
                        {
                            clipPath: 'inset(0% 0% 0% 0% round 18px)',
                            autoAlpha: 1,
                            duration: 0.75,
                            ease: 'expo.out',
                            stagger: 0.13,
                            clearProps: 'clipPath',
                        },
                        '-=0.75'
                    )
                    .fromTo(
                        '[data-hero-pill]',
                        { autoAlpha: 0 },
                        { autoAlpha: 1, duration: 0.5 },
                        '<0.2'
                    )

                const leaving = { trigger: section, start: 'top top+=70', end: 'bottom top+=70', scrub: true }
                gsap.fromTo('[data-hero-dim]', { opacity: 0 }, { opacity: 0.92, ease: 'power1.in', scrollTrigger: leaving })

                ScrollTrigger.create({
                    trigger: section,
                    start: 'top top+=70',
                    end: 'bottom top+=70',
                    onUpdate: (self) => scene.setScroll(self.progress),
                    onRefresh: (self) => scene.setScroll(self.progress),
                })
            }, sectionRef)
            cleanups.push(() => ctx.revert())
        }
        start()

        return () => {
            cancelled = true
            setLive(false)
            // Newest first: animations stop before the scene they drive is destroyed.
            cleanups.reverse().forEach((fn) => fn())
        }
    }, [reduceMotion])

    const takePhoto = () => {
        const scene = sceneRef.current
        if (!scene) return
        scene.flash(...lensPoint())
        gsap.timeline({ overwrite: 'auto' })
            .to(cameraRef.current, { scale: 1.07, rotation: -3, duration: 0.08, ease: 'power3.out' })
            .to(cameraRef.current, { scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' })
    }

    // Hovering or focusing a CTA turns the stage up; the film fill grows from the pointer.
    const excite = (e) => {
        sceneRef.current?.setEnergy(1)
        if (e.type !== 'pointerenter') return
        const r = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    const calm = () => sceneRef.current?.setEnergy(0)
    const ctaEvents = { onPointerEnter: excite, onPointerLeave: calm, onFocus: excite, onBlur: calm }

    const handleLogout = () => {
        if (loggingOut) return
        setMenuOpen(false)
        const authHeaders = auth?.getAuthHeaders ? auth.getAuthHeaders() : {}
        if (auth?.token) {
            setLoggingOut(true)
            fetch(`${host}/user/logout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders },
                redirect: 'follow',
            })
                .catch(() => {})
                .finally(() => {
                    auth.logout()
                    router.push('/userLogin')
                    setLoggingOut(false)
                })
        } else {
            auth?.logout?.()
            router.push('/userLogin')
        }
    }

    return (
        <section
            ref={sectionRef}
            className={`${styles.hero} ${live ? styles.live : ''}`}
            aria-label="Anwesha 2027 Hero"
        >
            {/* Hidden semantic title for accessibility and SEO */}
            <h1 className={styles.srOnly}>
                Anwesha 2027 — Annual Socio-Cultural Festival of IIT Patna
            </h1>

            {/* Static collage: first paint, and the fallback when the scene cannot run */}
            <div className={styles.collageWrap} aria-hidden="true">
                <picture>
                    <source media={PHONE} srcSet="/home27/hero/festival-collage-base-sm.webp" />
                    <img src={COLLAGE_BASE} alt="" className={styles.collageBase} loading="eager" />
                </picture>
                <div className={styles.collageColorMask}>
                    <picture>
                        <source media={PHONE} srcSet="/home27/hero/festival-collage-color-sm.webp" />
                        <img src={COLLAGE_COLOR} alt="" className={styles.collageColor} loading="eager" />
                    </picture>
                </div>
            </div>

            {/* Living collage */}
            <canvas ref={canvasRef} className={styles.scene} aria-hidden="true" />
            <div className={styles.vignette} aria-hidden="true" />

            {/* Foreground lighting: warm pool behind the CTAs, shade under the camera */}
            <div className={styles.stagePool} aria-hidden="true" />
            <div className={styles.cameraShade} aria-hidden="true" />

            {/* House lights: go down as the page scrolls on to the first act */}
            <div className={styles.houseLights} data-hero-dim aria-hidden="true" />

            {/* The camera is a real button: press it to flood the artwork with colour */}
            <button
                type="button"
                ref={cameraRef}
                className={styles.cameraWrap}
                data-hero-camera
                onClick={takePhoto}
                aria-label="Fire the camera flash and fill the artwork with colour"
                disabled={!live}
            >
                <img src={CAMERA} alt="" className={styles.cameraImg} draggable={false} />
            </button>

            {/* Top-right floating profile pill matching Group 48095874 */}
            <div className={styles.profileControl} data-hero-pill ref={menuRef}>
                <button
                    type="button"
                    className={styles.profilePill}
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    aria-label={isAuth ? 'Open account menu' : 'Open login and registration menu'}
                >
                    <span className={styles.avatarCircle} aria-hidden="true">
                        {isAuth && user?.full_name ? (
                            <span className={styles.avatarInitial}>
                                {user.full_name.charAt(0).toUpperCase()}
                            </span>
                        ) : (
                            <User size={22} strokeWidth={2.2} />
                        )}
                    </span>
                    <ChevronDown
                        size={22}
                        strokeWidth={2.4}
                        className={`${styles.chevron} ${menuOpen ? styles.chevronOpen : ''}`}
                        aria-hidden="true"
                    />
                </button>

                <AnimatePresence>
                    {menuOpen && (
                        <motion.div
                            role="menu"
                            className={styles.dropdown}
                            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {isAuth ? (
                                <>
                                    <div className={styles.dropdownHeader}>
                                        <span className={styles.dropdownName}>
                                            {user?.full_name || 'Anwesha Participant'}
                                        </span>
                                        {user?.anwesha_id && (
                                            <span className={styles.dropdownId}>
                                                {user.anwesha_id}
                                            </span>
                                        )}
                                    </div>
                                    <Link
                                        href="/profile"
                                        role="menuitem"
                                        className={styles.dropdownItem}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <User size={16} />
                                        Profile
                                    </Link>
                                    <Link
                                        href="/anweshapass"
                                        role="menuitem"
                                        className={styles.dropdownItem}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <Ticket size={16} />
                                        Get Passes
                                    </Link>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        className={`${styles.dropdownItem} ${styles.dropdownDanger}`}
                                        onClick={handleLogout}
                                        disabled={loggingOut}
                                    >
                                        <LogOut size={16} />
                                        {loggingOut ? 'Logging out…' : 'Log Out'}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href={`/userLogin?callbackUrl=${encodeURIComponent(router.asPath)}`}
                                        role="menuitem"
                                        className={styles.dropdownItem}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <User size={16} />
                                        Login
                                    </Link>
                                    <Link
                                        href="/userRegister"
                                        role="menuitem"
                                        className={styles.dropdownItem}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <UserPlus size={16} />
                                        Register
                                    </Link>
                                    <Link
                                        href="/anweshapass"
                                        role="menuitem"
                                        className={styles.dropdownItem}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <Ticket size={16} />
                                        Get Passes
                                    </Link>
                                </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Stacked centered hero CTAs using Next.js Link for instant prefetching */}
            <div className={styles.ctaStack}>
                <Link href="/userRegister" prefetch data-hero-cta className={styles.ctaButton} {...ctaEvents}>
                    <span className={styles.ctaLabel}>REGISTER</span>
                </Link>
                <Link href="/anweshapass" prefetch data-hero-cta className={styles.ctaButton} {...ctaEvents}>
                    <span className={styles.ctaLabel}>GET PASSES</span>
                </Link>
            </div>
        </section>
    )
}