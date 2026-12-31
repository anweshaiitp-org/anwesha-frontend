import Link from 'next/link'
import styles from './PalingenesisFooter.module.css'

const FOOTER_LINKS = [
    { label: 'Events', href: '/events' },
    { label: 'Merch', href: '/merch' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Teams', href: '/ourteam' },
    { label: 'Sponsors', href: '/oursponsors' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Profile', href: '/profile' },
    { label: 'Get Passes', href: '/anweshapass' },
]

export default function PalingenesisFooter() {
    return (
        <footer className={styles.footer}>
            {/* Original Figma geometric triangle mosaic SVG (Group 48095896.svg) */}
            <img
                src="/assets/about/footer-triangles.svg"
                alt=""
                aria-hidden="true"
                className={styles.trianglesBg}
            />

            <div className={styles.inner}>
                <div className={styles.topRow}>
                    <Link href="/" aria-label="Anwesha home" className={styles.logoLink}>
                        <img
                            src="/assets/about/footer-logo.svg"
                            alt="Anwesha IIT Patna — Palingenesis Reverie"
                            width={715}
                            height={293}
                            className={styles.logo}
                        />
                    </Link>

                    <address className={styles.contact}>
                        <span>Anwesha Office,</span>
                        <span>Indian Institute of Technology Patna,</span>
                        <span>Bihta, Patna - 801106</span>
                        <a href="tel:+918789445978" className={styles.phone}>
                            +91 87894 45978
                        </a>
                    </address>
                </div>

                <nav className={styles.navRow} aria-label="Footer navigation">
                    {FOOTER_LINKS.map((item) => (
                        <Link key={item.href} href={item.href} className={styles.navLink}>
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <hr className={styles.divider} />

                <div className={styles.bottomRow}>
                    <Link href="/privacy" className={styles.legalLink}>
                        Privacy Policy
                    </Link>
                    <Link href="/terms" className={styles.legalLink}>
                        Terms and conditions
                    </Link>
                </div>
            </div>
        </footer>
    )
}
