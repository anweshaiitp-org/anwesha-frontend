import Link from 'next/link'
import { useRouter } from 'next/router'
import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../authContext'
import styles from './PalingenesisHeader.module.css'

const LEFT_LINKS = [
    { label: 'Events', href: '/events', match: ['/events', '/events/[eventId]'] },
    { label: 'Schedule', href: '/schedule', match: ['/schedule'] },
    { label: 'Merch', href: '/merch', match: ['/merch', '/merchandise'] },
    { label: 'Gallery', href: '/gallery', match: ['/gallery'] },
]

const RIGHT_LINKS = [
    { label: 'Teams', href: '/ourteam', match: ['/ourteam'] },
    { label: 'Sponsors', href: '/oursponsors', match: ['/oursponsors'] },
    { label: 'About us', href: '/aboutus', match: ['/aboutus'] },
    { label: 'Contact US', href: '/contact', match: ['/contact'] },
]

const ALL_LINKS = [...LEFT_LINKS, ...RIGHT_LINKS]

export default function PalingenesisHeader() {
    const router = useRouter()
    const userData = useContext(AuthContext)
    const [menuOpen, setMenuOpen] = useState(false)

    const isActive = (item) => item.match.includes(router.pathname)

    useEffect(() => {
        setMenuOpen(false)
    }, [router.pathname])

    useEffect(() => {
        if (!menuOpen) return
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const handleKey = (e) => {
            if (e.key === 'Escape') setMenuOpen(false)
        }
        const handleResize = () => {
            if (window.innerWidth > 1024) setMenuOpen(false)
        }
        window.addEventListener('keydown', handleKey)
        window.addEventListener('resize', handleResize)
        return () => {
            document.body.style.overflow = prevOverflow
            window.removeEventListener('keydown', handleKey)
            window.removeEventListener('resize', handleResize)
        }
    }, [menuOpen])

    return (
        <>
            <header className={styles.header}>
                <nav className={styles.inner} aria-label="Primary navigation">
                    <div className={styles.navGroupLeft}>
                        {LEFT_LINKS.map((item) => {
                            const active = isActive(item)
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {item.label}
                                </Link>
                            )
                        })}
                    </div>

                    <Link href="/" className={styles.logoLink} aria-label="Anwesha home">
                        <img
                            src="/assets/about/footer-logo.svg"
                            alt="Anwesha IIT Patna — Palingenesis Reverie"
                            width={715}
                            height={293}
                            className={styles.logo}
                        />
                    </Link>

                    <div className={styles.navGroupRight}>
                        {RIGHT_LINKS.map((item) => {
                            const active = isActive(item)
                            return (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {item.label}
                                </Link>
                            )
                        })}
                    </div>

                    <button
                        type="button"
                        className={`${styles.menuButton} ${menuOpen ? styles.menuButtonOpen : ''}`}
                        onClick={() => setMenuOpen((open) => !open)}
                        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={menuOpen}
                        aria-controls="palingenesis-mobile-drawer"
                    >
                        <span className={styles.menuBars} aria-hidden="true">
                            <span className={styles.menuBar} />
                            <span className={styles.menuBar} />
                            <span className={styles.menuBar} />
                        </span>
                    </button>
                </nav>
            </header>

            <nav
                id="palingenesis-mobile-drawer"
                className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ''}`}
                aria-label="Mobile navigation"
                aria-hidden={!menuOpen}
            >
                <ul className={styles.drawerList}>
                    {ALL_LINKS.map((item) => {
                        const active = isActive(item)
                        return (
                            <li key={item.label}>
                                <Link
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    className={`${styles.drawerLink} ${active ? styles.drawerLinkActive : ''}`}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {item.label}
                                </Link>
                            </li>
                        )
                    })}
                </ul>

                <div className={styles.drawerFooter}>
                    <Link
                        href="/anweshapass"
                        onClick={() => setMenuOpen(false)}
                        className={styles.drawerSecondary}
                    >
                        Get Passes
                    </Link>
                    <Link
                        href={userData?.isAuth ? '/profile' : `/userLogin?callbackUrl=${encodeURIComponent(router.asPath)}`}
                        onClick={() => setMenuOpen(false)}
                        className={styles.drawerSecondary}
                    >
                        {userData?.isAuth ? 'Profile' : 'Login'}
                    </Link>
                </div>
            </nav>
        </>
    )
}
