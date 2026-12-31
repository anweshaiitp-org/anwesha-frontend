import React from 'react'
import Link from 'next/link'
import { publicImage } from '../../../lib/publicImage'
import styles from './Sponsors.module.css'

// Uses verified local sponsor assets from the repo + Figma extracted marks
// so no external Google Drive rate-limits or broken images appear on the homepage.
const SPONSOR_LOGOS = [
    { name: 'State Bank of India', src: '/home27/sponsors/sbi.png', href: 'https://sbi.co.in/' },
    { name: 'Pizza Hut', src: '/home27/sponsors/pizza-hut.png', href: 'https://www.pizzahut.co.in/' },
    { name: 'Zomato', src: '/home27/sponsors/zomato.webp', href: 'https://www.zomato.com/' },
    { name: 'JioSaavn', src: '/sponsors/2026/jiosaavn.jpeg', href: 'https://www.jiosaavn.com/' },
    { name: 'Myntra', src: '/sponsors/2026/myntra.png', href: 'https://www.myntra.com/' },
    { name: 'NTPC', src: '/sponsors/2026/National_Thermal_Power_logo.svg', href: 'https://ntpc.co.in/' },
    { name: 'Comfed Sudha', src: '/sponsors/2026/comfed.jpeg', href: 'http://www.sudha.coop/' },
    { name: 'Connplex Cinemas', src: '/sponsors/2026/connplex.jpeg', href: '/oursponsors' },
    { name: 'Carnival', src: '/sponsors/2026/carnival.jpeg', href: '/oursponsors' },
    { name: 'Testbook', src: '/sponsors/2023/testbook.png', href: 'https://testbook.com/' },
]

/** Our Proud Sponsors: heading above, and a seamless marquee of logos that nothing covers. */
export default function SponsorsSection() {
    const marqueeItems = [...SPONSOR_LOGOS, ...SPONSOR_LOGOS]

    return (
        <section
            id="sponsors"
            className={styles.section}
            aria-labelledby="sponsors-heading"
        >
            <div className={styles.marqueeViewport} aria-label="Our sponsors and partners">
                <div className={styles.marqueeTrack}>
                    {marqueeItems.map((sponsor, idx) => {
                        const isExternal = sponsor.href.startsWith('http')
                        const cardContent = (
                            <img
                                src={publicImage(sponsor.src)}
                                alt={sponsor.name}
                                className={styles.logoImg}
                                loading="eager"
                            />
                        )

                        return isExternal ? (
                            <a
                                key={`${sponsor.name}-${idx}`}
                                href={sponsor.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.logoCard}
                                aria-label={sponsor.name}
                            >
                                {cardContent}
                            </a>
                        ) : (
                            <Link
                                key={`${sponsor.name}-${idx}`}
                                href={sponsor.href}
                                className={styles.logoCard}
                                aria-label={sponsor.name}
                            >
                                {cardContent}
                            </Link>
                        )
                    })}
                </div>
            </div>

            <div className={styles.overlay}>
                <div className={styles.textBlock}>
                    <h2 id="sponsors-heading" className={styles.heading}>
                        OUR PROUD SPONSORS
                    </h2>
                    <p className={styles.subtitle}>
                        Strengthening the Vision Together
                    </p>
                </div>
            </div>
        </section>
    )
}
