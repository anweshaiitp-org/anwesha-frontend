'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from 'react-icons/fa6'
import styles from './Footer.module.css'

const SOCIALS = [
    { label: 'Instagram', href: 'https://www.instagram.com/anwesha_iitpatna/', Icon: FaInstagram },
    { label: 'Facebook', href: 'https://www.facebook.com/anwesha.iitpatna/', Icon: FaFacebookF },
    { label: 'X (Twitter)', href: 'https://twitter.com/anweshaiitpat/', Icon: FaXTwitter },
    { label: 'YouTube', href: 'https://www.youtube.com/@AnweshaIITP', Icon: FaYoutube },
]

// Developers is the gold pill next to the social links.
const FOOTER_LINKS = [
    { label: 'Events', href: '/events' },
    { label: 'Workshops', href: '/workshops' },
    { label: 'Map', href: '/map' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Teams', href: '/ourteam' },
    { label: 'Schedule', href: '/schedule' },
    { label: 'Sponsors', href: '/oursponsors' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Profile', href: '/profile' },
    { label: 'Get Passes', href: '/anweshapass' },
]

/**
 * Site footer matching Figma Frame 239505 (4032:104427):
 * #151415 background, combined geometric triangle pattern at 8% opacity,
 * oversized left Anwesha logo, right-aligned real office address & contacts,
 * centered Cormorant Garamond navigation links, glowing divider line,
 * and Privacy Policy / Terms & Conditions bottom row.
 */
const Footer = () => {
    const pathname = usePathname()
    const devRef = useRef(null)

    // One shine across the developers pill, the first time it is fully on screen
    useEffect(() => {
        const pill = devRef.current
        if (!pill || !('IntersectionObserver' in window)) return undefined
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return
                pill.setAttribute('data-shine', '')
                observer.disconnect()
            },
            { threshold: 1 }
        )
        observer.observe(pill)
        return () => observer.disconnect()
    }, [])

    const isCA_page = pathname === '/campusambassador' || pathname === '/social-icon'

  return (
    <footer className={clsx(styles.footer, isCA_page && "w-[100vw]")}>
            {/* Geometric triangle pattern from Figma Frame 239505, behind everything else */}
            <div className={styles.patternLayer} aria-hidden="true">
                <img src="/home27/footer/pattern.svg" alt="" className={styles.patternImg} />
            </div>

            <div className={styles.inner}>
                <div className={styles.topRow}>
                    <div className={styles.brandCol}>
                        <Link href="/" aria-label="Anwesha home" className={styles.logoLink}>
                            <Image
                                src="/navbar/logo.svg"
                                alt="Anwesha IIT Patna — Palingenesis Reverie"
                                width={693}
                                height={247}
                                className={styles.logoImg}
                            />
                        </Link>

                        <ul className={styles.socials} aria-label="Social links and developers">
                            {SOCIALS.map(({ label, href, Icon }) => (
                                <li key={label}>
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={label}
                                    >
                                        <Icon size={17} />
                                    </a>
                                </li>
                            ))}
                            <li className={styles.devItem}>
                                <Link
                                    ref={devRef}
                                    href="/developers"
                                    className={styles.devPill}
                                    aria-current={pathname === '/developers' ? 'page' : undefined}
                                >
                                    <span className={styles.code} aria-hidden="true">
                                        <i>&lt;</i>
                                        <i>/</i>
                                        <i>&gt;</i>
                                    </span>
                                    Meet the developers
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <address className={styles.addressCol}>
                        <p>Anwesha Office,</p>
                        <p>Indian Institute of Technology Patna,</p>
                        <p>Bihta, Patna - 801106</p>
                        <p className={styles.contactLine}>
                            Technical:{' '}
                            <a href="tel:+918789445978" className={styles.phoneLink}>
                                +91 87894 45978
                            </a>
                        </p>
                        <p className={styles.contactLine}>
                            Payments:{' '}
                            <a href="tel:+918467989069" className={styles.phoneLink}>
                                +91 84679 89069
                            </a>
                        </p>
                        <p className={styles.contactLine}>
                            <a href="mailto:anwesha@iitp.ac.in">anwesha@iitp.ac.in</a>
                        </p>
                    </address>
                </div>

                <nav className={styles.navRow} aria-label="Footer navigation">
                    {FOOTER_LINKS.map((link) => (
                        <Link
                            key={link.label}
                            href={link.href}
                            className={styles.navLink}
                            aria-current={pathname === link.href ? 'page' : undefined}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <div className={styles.dividerWrap} aria-hidden="true">
                    <img
                        src="/home27/footer/divider-line.svg"
                        alt=""
                        className={styles.dividerImg}
                    />
                </div>

                <div className={styles.bottomRow}>
                    <Link href="/privacy" className={styles.legalLink}>
                        Privacy Policy
                    </Link>
                    <span className={styles.copyright}>
                        © 2027 Anwesha, IIT Patna
                    </span>
                    <Link href="/terms" className={styles.legalLink}>
                        Terms and conditions
                    </Link>
                </div>
            </div>
        </footer>
    )
}

export default Footer
