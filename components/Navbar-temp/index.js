import styles from './styles.module.css'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useContext, useEffect, useRef } from 'react'
import { AuthContext } from '../authContext'
import { useRouter } from 'next/router'
import { ButtonLoader } from '../Loader'
import { ChevronRight, LogOut, Menu, X } from 'lucide-react'
import { useFestCatalog } from '../../lib/useFestCatalog'
import LiveBadge, { LIVE_BADGE } from '../Fest/LiveBadge'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

// Exact Figma Frame 239569 top-bar links split symmetrically around the centered logo.
const LEFT_LINKS = [
    { label: 'Events', href: '/events', match: ['/events', '/events/[eventId]'] },
    { label: 'Schedule', href: '/schedule', match: ['/schedule'] },
    { label: 'Map', href: '/map', match: ['/map'] },
    { label: 'Gallery', href: '/gallery', match: ['/gallery'] },
]

const RIGHT_LINKS = [
    { label: 'Teams', href: '/ourteam', match: ['/ourteam'] },
    { label: 'Sponsors', href: '/oursponsors', match: ['/oursponsors'] },
    { label: 'About us', href: '/aboutus', match: ['/aboutus'] },
    { label: 'Contact us', href: '/contact', match: ['/contact'] },
]

const DRAWER_LINKS = [
    { label: 'Home', href: '/', match: ['/'] },
    { label: 'Events', href: '/events', match: ['/events', '/events/[eventId]'] },
    { label: 'Schedule', href: '/schedule', match: ['/schedule'] },
    { label: 'Workshops', href: '/workshops', match: ['/workshops'] },
    { label: 'Map', href: '/map', match: ['/map'] },
    { label: 'Merch', href: '/merch', match: ['/merch', '/merchandise'] },
    { label: 'Gallery', href: '/gallery', match: ['/gallery'] },
    { label: 'Teams', href: '/ourteam', match: ['/ourteam'] },
    { label: 'Developers', href: '/developers', match: ['/developers'] },
    { label: 'Sponsors', href: '/oursponsors', match: ['/oursponsors'] },
    { label: 'About us', href: '/aboutus', match: ['/aboutus'] },
    { label: 'Contact us', href: '/contact', match: ['/contact'] },
]

const cn = (...classes) => classes.filter(Boolean).join(' ')

/**
 * Global navigation bar redesigned to match Figma Frame 239569:
 * #121212 70px bar with Cormorant Garamond links symmetrically flanking
 * the centered Anwesha Palingenesis Reverie logo.
 * The bar is identical on every route. Passes and login are reached from the
 * homepage hero, the footer and the mobile drawer.
 */
function Navigation() {
    const userData = useContext(AuthContext)
    const { passesLive } = useFestCatalog()
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)
    const [isNavigating, setIsNavigating] = useState(false)
    const router = useRouter()

    // Show immediate visual progress feedback during Next.js route transitions.
    useEffect(() => {
        const onStart = (url) => {
            if (url !== router.asPath) setIsNavigating(true)
        }
        const onDone = () => setIsNavigating(false)
        router.events.on('routeChangeStart', onStart)
        router.events.on('routeChangeComplete', onDone)
        router.events.on('routeChangeError', onDone)
        return () => {
            router.events.off('routeChangeStart', onStart)
            router.events.off('routeChangeComplete', onDone)
            router.events.off('routeChangeError', onDone)
        }
    }, [router.events, router.asPath])

    const refNav = useRef(null)

    useEffect(() => {
        setDrawerOpen(false)
    }, [router.pathname])

    useEffect(() => {
        if (!drawerOpen) return
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setDrawerOpen(false)
        }
        const onResize = () => {
            if (window.innerWidth > 1050) setDrawerOpen(false)
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('resize', onResize)
        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('resize', onResize)
        }
    }, [drawerOpen])

    const toggleDrawer = () => setDrawerOpen((open) => !open)
    const closeDrawer = () => setDrawerOpen(false)

    const handleLogout = () => {
        if (loggingOut) return
        const authHeaders = userData?.getAuthHeaders
            ? userData.getAuthHeaders()
            : {}

        if (userData?.token) {
            setLoggingOut(true)
            fetch(`${host}/user/logout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
                redirect: 'follow',
            })
                .catch((err) => {
                    console.error('[Navbar] Logout API error:', err)
                })
                .finally(() => {
                    userData.logout()
                    router.push('/userLogin')
                    setLoggingOut(false)
                })
        } else {
            userData.logout()
            router.push('/userLogin')
        }
    }

    const renderNavLink = (link) => {
        const active = link.match.includes(router.pathname)
        return (
            <li key={link.label}>
                <Link
                    className={cn(styles.linknav, active && styles.linkActive)}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                >
                    {link.label}
                </Link>
            </li>
        )
    }

    return (
        <>
            <header
                id="nav_div"
                className={cn(styles.mainNav, router.pathname === '/anweshapass' && styles.blended)}
                ref={refNav}
            >
                <button
                    type="button"
                    className={styles.hamburger}
                    onClick={toggleDrawer}
                    aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={drawerOpen}
                    aria-controls="drawer"
                >
                    <span className={styles.hamburgerFallback} aria-hidden="true">
                        {drawerOpen ? <X size={26} /> : <Menu size={26} />}
                    </span>
                </button>

                <nav className={styles.leftLinks} aria-label="Primary left navigation">
                    <ul>{LEFT_LINKS.map(renderNavLink)}</ul>
                </nav>

                <Link
                    href="/"
                    onClick={closeDrawer}
                    className={styles.navLogo}
                    aria-label="Anwesha 2027 Home"
                >
                    <Image
                        className="nav_logo"
                        src="/navbar/logo.svg"
                        alt="Anwesha — Palingenesis Reverie"
                        width={122}
                        height={48}
                        priority
                    />
                </Link>

                <div className={styles.rightCluster}>
                    <nav className={styles.rightLinks} aria-label="Primary right navigation">
                        <ul>{RIGHT_LINKS.map(renderNavLink)}</ul>
                    </nav>
                </div>
                {isNavigating && (
                    <span className={styles.navProgress} aria-hidden="true" />
                )}
            </header>

            <nav
                id="drawer"
                className={cn(styles.nav_drawer, drawerOpen && styles.nav_drawer_open)}
                aria-label="Mobile navigation"
                aria-hidden={!drawerOpen}
            >
                {userData.isAuth && userData.state?.user && (
                    <Link href="/profile" className={styles.drawer_user} onClick={closeDrawer}>
                        <span className={styles.drawer_avatar} aria-hidden="true">
                            {(userData.state.user.full_name || 'A').charAt(0).toUpperCase()}
                        </span>
                        <span className={styles.drawer_user_text}>
                            <span className={styles.drawer_user_name}>
                                {userData.state.user.full_name || 'My profile'}
                            </span>
                            <span className={styles.drawer_user_id}>
                                {userData.state.user.anwesha_id || 'View profile'}
                            </span>
                        </span>
                        <ChevronRight size={20} aria-hidden="true" />
                    </Link>
                )}

                <ul className={styles.drawer_links}>
                    {DRAWER_LINKS.map((link) => {
                        const active = link.match.includes(router.pathname)
                        return (
                            <li key={link.label}>
                                <Link
                                    href={link.href}
                                    onClick={closeDrawer}
                                    className={cn(styles.drawer_link, active && styles.drawer_link_active)}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {link.label}
                                    <ChevronRight size={18} aria-hidden="true" />
                                </Link>
                            </li>
                        )
                    })}
                </ul>

                <div className={styles.drawer_actions}>
                    <Link
                        href="/anweshapass"
                        onClick={closeDrawer}
                        className={styles.drawer_primary}
                        aria-label={passesLive ? 'Get Passes, on sale now' : undefined}
                    >
                        Get Passes
                        {passesLive && <LiveBadge className={`${LIVE_BADGE} ml-1`} />}
                    </Link>
                    {userData.isAuth ? (
                        <button
                            type="button"
                            className={styles.drawer_secondary}
                            onClick={handleLogout}
                            disabled={loggingOut}
                        >
                            <ButtonLoader loading={loggingOut} label="Logging out">
                                <LogOut size={18} aria-hidden="true" />
                                Log Out
                            </ButtonLoader>
                        </button>
                    ) : (
                        <Link
                            href={`/userLogin?callbackUrl=${encodeURIComponent(router.asPath)}`}
                            onClick={closeDrawer}
                            className={styles.drawer_secondary}
                        >
                            Login
                        </Link>
                    )}
                </div>
            </nav>
        </>
    )
}

export default Navigation
