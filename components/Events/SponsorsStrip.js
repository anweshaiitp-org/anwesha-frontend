import styles from '../../styles/events.module.css'
import { publicImage } from '../../lib/publicImage'

const SPONSORS = [
    { name: 'AI Summit', src: '/sponsors/2026/aisummit.webp' },
    { name: 'BCD', src: '/sponsors/2026/bcd.jpeg' },
    { name: 'Carnival', src: '/sponsors/2026/carnival.jpeg' },
    { name: 'Comfed', src: '/sponsors/2026/comfed.jpeg' },
    { name: 'Connplex', src: '/sponsors/2026/connplex.jpeg' },
    { name: 'JioSaavn', src: '/sponsors/2026/jiosaavn.jpeg' },
    { name: 'Myntra', src: '/sponsors/2026/myntra.png' },
    { name: 'NTPC', src: '/sponsors/2026/National_Thermal_Power_logo.svg' },
]

export default function SponsorsStrip() {
    // Duplicate sequence once for a seamless infinite CSS marquee loop
    const track = [...SPONSORS, ...SPONSORS]

    return (
        <section className={styles.sponsorsSection} aria-labelledby="sponsors-heading">
            <div className={styles.sponsorsTitle}>
                <h2 id="sponsors-heading">Our Proud Sponsors</h2>
                <h3>Strengthening the Vision Together</h3>
            </div>

            <div className={styles.sponsorsViewport}>
                <div className={styles.sponsorsTrack}>
                    {track.map((sponsor, idx) => (
                        <div
                            key={`${sponsor.name}-${idx}`}
                            className={styles.sponsorTile}
                            aria-hidden={idx >= SPONSORS.length ? 'true' : undefined}
                        >
                            <img
                                src={publicImage(sponsor.src)}
                                alt={idx < SPONSORS.length ? sponsor.name : ''}
                                className={styles.sponsorLogo}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
