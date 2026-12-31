import Head from 'next/head'
import Seo from '../components/Seo'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import styles from '../styles/oursponsors.module.css'
import {
    YEAR_OPTIONS,
    SPONSORS_BY_YEAR,
    getSponsorImageCandidates,
    normalizeSponsorLink,
} from '../lib/sponsorsData'
import { SUPPORT_EMAIL } from '../lib/externalPayment'

const SPONSOR_MAIL = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Sponsoring Anwesha 2027')}`

function groupSponsorsByPartner(sponsors) {
    const groups = []
    const byPartner = new Map()

    for (const sponsor of sponsors) {
        const partner = sponsor.partner || 'Partners'
        if (!byPartner.has(partner)) {
            const entry = { partner, sponsors: [] }
            byPartner.set(partner, entry)
            groups.push(entry)
        }
        byPartner.get(partner).sponsors.push(sponsor)
    }

    return groups
}

function SponsorCard({ sponsor, variant }) {
    const candidates = useMemo(() => getSponsorImageCandidates(sponsor), [sponsor])
    const [candidateIndex, setCandidateIndex] = useState(0)

    useEffect(() => {
        setCandidateIndex(0)
    }, [sponsor])

    const imgSrc = candidates[candidateIndex] || ''
    const href = normalizeSponsorLink(sponsor.link)
    const isTitle = variant === 'title'

    const handleImageError = () => {
        setCandidateIndex((prev) => prev + 1)
    }

    const content = (
        <>
            <div className={isTitle ? styles.titleLogoBox : styles.logoBox}>
                {imgSrc ? (
                    <img
                        src={imgSrc}
                        alt={sponsor.name || sponsor.partner}
                        className={styles.logoImg}
                        loading={isTitle ? 'eager' : 'lazy'}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={handleImageError}
                    />
                ) : (
                    <span className={styles.logoFallback}>
                        {sponsor.name || sponsor.partner}
                    </span>
                )}
            </div>
            <div className={isTitle ? styles.titleSponsorText : styles.sponsorText}>
                <h3>{sponsor.name}</h3>
                {sponsor.partner && <p>{sponsor.partner}</p>}
            </div>
        </>
    )

    const cardClass = isTitle ? styles.titleSponsorCard : styles.sponsorCard

    if (href) {
        return (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={cardClass}
            >
                {content}
            </a>
        )
    }

    return <div className={cardClass}>{content}</div>
}

export default function Oursponsors() {
    const [year, setYear] = useState('spons26')
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const current = SPONSORS_BY_YEAR[year] || SPONSORS_BY_YEAR.spons26
    const isGroupedYear = year !== 'spons23'
    const groupedSponsors = useMemo(
        () => (isGroupedYear ? groupSponsorsByPartner(current.otherSponsors) : []),
        [isGroupedYear, current.otherSponsors]
    )

    return (
        <div className={styles.pageContainer}>
            <Seo
                title="Sponsors &amp; Partners | Anwesha 2027, IIT Patna"
                description="The sponsors and partners of Anwesha, the annual socio-cultural festival of IIT Patna."
                path="/oursponsors"
            />
            <Head>
                <link rel="preconnect" href="https://lh3.googleusercontent.com" />
                <link rel="dns-prefetch" href="https://lh3.googleusercontent.com" />
            </Head>

            <div className={styles.cosmicBackdrop} aria-hidden="true">
                <img
                    src="/sponsors/sponsors-bg.jpg"
                    alt=""
                    decoding="async"
                    className={styles.skyImg}
                />
            </div>

            <main className={styles.container}>
                <h1 className={styles.teamHeader}>OUR SPONSORS</h1>

                <div className={styles.dropdownContainer} ref={dropdownRef}>
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        className={styles.dropdownButton}
                        aria-expanded={isOpen}
                    >
                        Previous Years Sponsors
                        <span
                            className={`${styles.arrow} ${isOpen ? styles.arrowOpen : ''}`}
                        >
                            ▼
                        </span>
                    </button>
                    {isOpen && (
                        <div className={styles.dropdownContent}>
                            {YEAR_OPTIONS.map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => {
                                        setYear(opt.key)
                                        setIsOpen(false)
                                    }}
                                    className={`${styles.dropdownOption} ${year === opt.key ? styles.dropdownOptionActive : ''}`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <section id="sponsor-us" className={styles.sponsorUs} aria-labelledby="sponsor-us-title">
                    <h2 id="sponsor-us-title">Want to sponsor our fest?</h2>
                    <p>
                        Write to us at <a href={SPONSOR_MAIL}>{SUPPORT_EMAIL}</a>
                    </p>
                </section>

                {current.titleSponsors.length > 0 && (
                    <>
                        <h2 className={styles.tittle_sponsors}>Title Sponsors</h2>
                        <div className={styles.sponsorWrapper}>
                            {current.titleSponsors.map((sponsor, idx) => (
                                <SponsorCard
                                    key={`${year}-title-${sponsor.name}-${idx}`}
                                    sponsor={sponsor}
                                    variant="title"
                                />
                            ))}
                        </div>
                    </>
                )}

                <div className={styles.coordinators}>
                    <div className={styles.picContainer}>
                        {isGroupedYear ? (
                            groupedSponsors.map((category) => (
                                <div
                                    key={`${year}-${category.partner}`}
                                    className={styles.partnerGroup}
                                >
                                    <h3 className={styles.partnerHeading}>
                                        {category.partner}
                                    </h3>
                                    <div className={styles.sponsorGrid}>
                                        {category.sponsors.map((sponsor, idx) => (
                                            <SponsorCard
                                                key={`${year}-${category.partner}-${sponsor.name}-${idx}`}
                                                sponsor={sponsor}
                                                variant="other"
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className={styles.sponsorGrid}>
                                {current.otherSponsors.map((sponsor, idx) => (
                                    <SponsorCard
                                        key={`${year}-${sponsor.name}-${idx}`}
                                        sponsor={sponsor}
                                        variant="other"
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}
