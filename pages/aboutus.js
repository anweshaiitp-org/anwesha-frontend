import Head from 'next/head'
import Link from 'next/link'
import { useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { Confetti } from '../components/AboutUs/Decorations'
import PhotoDeck from '../components/AboutUs/PhotoDeck'
import CoordinatorIntroduction from '../components/AboutUs/CoordinatorIntroduction'
import InitiativesSection from '../components/AboutUs/InitiativesSection'
import { useColourReturn } from '../components/AboutUs/useColourReturn'
import { useLively } from '../components/AboutUs/useLively'
import SponsorsStrip from '../components/Events/SponsorsStrip'
import { Waves } from '../components/Legal/LegalPageLayout'
import { useReadingLight } from '../components/Legal/useReadingLight'
import legal from '../styles/legal-document.module.css'
import styles from '../styles/aboutUs.module.css'

const PAGE_TITLE = 'About Us | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    "Learn about Anwesha, IIT Patna's annual socio-cultural-management extravaganza since 2010 — coordinators' message and core festival initiatives."
const PAGE_URL = 'https://anwesha.iitp.ac.in/aboutus'

// The page's ground colour while each section is being read, as on the Terms page
const SCENES = { sustainable: 1, roots: 2 }

const Aboutus = () => {
    const pageRef = useRef(null)
    useColourReturn(pageRef)
    useLively(pageRef)
    const active = useReadingLight(pageRef, 'coordinators')

    return (
        <div
            ref={pageRef}
            className={`${legal.page} ${legal.rulebook} ${styles.about}`}
            data-scene={SCENES[active] || 0}
        >
            <Head>
                <title>{PAGE_TITLE}</title>
                <meta name="description" content={PAGE_DESCRIPTION} />
                <link rel="canonical" href={PAGE_URL} key="canonical" />
                <meta property="og:type" content="website" key="og:type" />
                <meta property="og:url" content={PAGE_URL} key="og:url" />
                <meta property="og:title" content={PAGE_TITLE} key="og:title" />
                <meta property="og:description" content={PAGE_DESCRIPTION} key="og:description" />
                <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
                <meta name="twitter:title" content={PAGE_TITLE} key="twitter:title" />
                <meta name="twitter:description" content={PAGE_DESCRIPTION} key="twitter:description" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>

            <div className={legal.progress} aria-hidden="true" />

            <header className={legal.hero}>
                <Confetti />
                <div className={legal.heroInner}>
                    <div className={legal.heroText}>
                        <h1 aria-label="About us">
                            {[...'About'].map((letter, index) => (
                                <i key={letter} style={{ '--n': index }} aria-hidden="true">
                                    {letter}
                                </i>
                            ))}{' '}
                            <span aria-hidden="true">
                                <i style={{ '--n': 5 }}>u</i>
                                <i style={{ '--n': 6 }}>s</i>
                            </span>
                        </h1>
                    </div>
                    <div className={legal.heroArt}>
                        <PhotoDeck />
                    </div>
                </div>
                <Waves />
            </header>

            <main className={styles.main} data-article>
                <CoordinatorIntroduction active={active} />
                <InitiativesSection active={active} />
            </main>

            <nav className={`${legal.next} ${styles.next}`} aria-label="Related pages">
                <Link href="/events" className={legal.nextMain}>
                    Explore events
                    <ArrowRight size={20} aria-hidden="true" />
                </Link>
                <Link href="/contact">Contact Us</Link>
            </nav>

            <SponsorsStrip />
        </div>
    )
}

export default Aboutus
