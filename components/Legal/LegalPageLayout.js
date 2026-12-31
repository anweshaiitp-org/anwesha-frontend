import { useRef } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUp } from 'lucide-react'
import styles from '../../styles/legal-document.module.css'
import Seo from '../Seo'
import { prefersStill } from '../Profile/redesign/motion'
import { TableOfContents } from './TableOfContents'
import { useReadingLight } from './useReadingLight'

export function Waves() {
    return (
        <svg className={styles.waves} viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 92C220 6 400 14 640 70s520 30 800-52v182H0Z" />
            <path d="M0 112C230 34 420 44 660 94s520 24 780-44v150H0Z" />
            <path d="M0 120C230 46 430 58 670 104s510 20 770-38v134H0Z" />
            <path d="M0 146C250 84 450 96 690 130s500 10 750-32v102H0Z" />
            <path d="M0 172c260-46 470-34 710-10s480-2 730-24v62H0Z" className={styles.waveFront} />
        </svg>
    )
}

const ART = {
    dancer: '/home27/profile/dancer.webp',
    bird: '/home27/hero/layer-bird.webp',
    camera: '/home27/hero/camera-cutout.webp',
    statue: '/home27/hero/passes-statue.webp',
}

/** A clause's number: a stamp in the rulebook, a padlock that clicks shut in the privacy page. */
function SectionMark({ num, locks }) {
    return (
        <span className={styles.mark}>
            {locks && (
                <svg viewBox="0 0 48 60" aria-hidden="true">
                    <path d="M12 28V18a12 12 0 0 1 24 0v10" />
                    <rect x="3" y="26" width="42" height="32" rx="7" />
                </svg>
            )}
            <b>{num}</b>
        </span>
    )
}

/**
 * Shared frame of the Terms and Privacy pages: hero, contents, reading light, progress and links.
 * `variant` is 'rulebook' (carnival) or 'vault' (daylight, padlocks). All text comes from `sections`.
 * Each group lights the page in its own colour, and each section picks how its text is set with `look`:
 * card, ticket, ledger, bare, letter, file or poster.
 */
export function LegalPageLayout({ variant, metaTitle, description, title, lead, art, sections, groups, next }) {
    const rootRef = useRef(null)
    const activeId = useReadingLight(rootRef, sections[0].id)
    const scene = groups.findIndex((group) => group.id === sections.find(({ id }) => id === activeId).group)

    const goTo = (id) => {
        const section = document.getElementById(id)
        if (!section) return
        section.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: 'start' })
        window.history.replaceState(window.history.state, '', `#${id}`)
        section.querySelector('h2').focus({ preventScroll: true })
    }
    const toTop = () => {
        window.scrollTo({ top: 0, behavior: prefersStill() ? 'auto' : 'smooth' })
        rootRef.current.querySelector('h1').focus({ preventScroll: true })
    }

    return (
        <>
            <Seo title={metaTitle} description={description} />

            <div ref={rootRef} className={`${styles.page} ${styles[variant]}`} data-scene={scene}>
                <div className={styles.progress} aria-hidden="true" />

                <header className={styles.hero}>
                    <div className={styles.heroInner}>
                        <div className={styles.heroText}>
                            <h1 tabIndex={-1}>{title}</h1>
                            <p>{lead}</p>
                        </div>
                        <div className={styles.heroArt} aria-hidden="true">
                            {art}
                        </div>
                    </div>
                    <Waves />
                </header>

                <div className={styles.body}>
                    <TableOfContents sections={sections} groups={groups} activeId={activeId} onPick={goTo} />

                    <main className={styles.article} data-article>
                        {groups.map((group) => (
                            <div key={group.id} className={styles.group}>
                                <p className={styles.ribbon}>
                                    <span>{group.label}</span>
                                </p>
                                {sections
                                    .filter((section) => section.group === group.id)
                                    .map((section) => (
                                        <section
                                            key={section.id}
                                            id={section.id}
                                            data-section
                                            data-active={activeId === section.id || undefined}
                                            className={`${styles.section} ${styles[section.look]}`}
                                            aria-labelledby={`${section.id}-title`}
                                        >
                                            <div className={styles.sheet}>
                                                <div className={styles.sectionHead}>
                                                    <SectionMark num={section.num} locks={variant === 'vault'} />
                                                    <h2 id={`${section.id}-title`} tabIndex={-1}>
                                                        {section.title}
                                                    </h2>
                                                </div>
                                                <div className={styles.prose} data-body>
                                                    {section.content}
                                                </div>
                                            </div>
                                            {section.art && (
                                                <img src={ART[section.art]} alt="" className={styles.sectionArt} />
                                            )}
                                        </section>
                                    ))}
                            </div>
                        ))}
                    </main>
                </div>

                <nav className={styles.next} aria-label="Related pages">
                    <Link href={next.href} className={styles.nextMain}>
                        {next.label}
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                    <Link href="/contact">Contact Us</Link>
                </nav>

                <button type="button" className={styles.toTop} onClick={toTop} aria-label="Back to top">
                    <svg viewBox="0 0 60 60" aria-hidden="true">
                        <circle cx="30" cy="30" r="27" />
                        <circle cx="30" cy="30" r="27" pathLength="1" />
                    </svg>
                    <ArrowUp size={22} aria-hidden="true" />
                </button>
            </div>
        </>
    )
}
