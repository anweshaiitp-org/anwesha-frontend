import Head from 'next/head'
import Seo from '../components/Seo'
import { useCallback, useEffect, useState } from 'react'
import ScrollThread from '../components/Home/shared/ScrollThread'
import useFreshScrollTriggers from '../components/Home/shared/useFreshScrollTriggers'
import TeamHero from '../components/Team/TeamHero'
import TeamSection from '../components/Team/TeamSection'
import styles from '../components/Team/Team.module.css'
import { fetchTeamSectionsFromSheet } from '../lib/teamSheet'

const TEAM_CACHE_KEY = 'anwesha_team_sections_v3'
let memoryCachedSections = null

function readCachedTeamSections() {
    if (
        Array.isArray(memoryCachedSections) &&
        memoryCachedSections.length > 0
    ) {
        return memoryCachedSections
    }
    if (typeof window === 'undefined') return null
    try {
        const raw = window.sessionStorage.getItem(TEAM_CACHE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
            memoryCachedSections = parsed
            return parsed
        }
    } catch {
        // Ignore storage errors
    }
    return null
}

function writeCachedTeamSections(sections) {
    if (!Array.isArray(sections) || sections.length === 0) return
    memoryCachedSections = sections
    if (typeof window === 'undefined') return
    try {
        window.sessionStorage.setItem(TEAM_CACHE_KEY, JSON.stringify(sections))
    } catch {
        // Ignore storage errors
    }
}

export async function getStaticProps() {
    try {
        const initialSections = await fetchTeamSectionsFromSheet({
            timeoutMs: 3500,
            retries: 0,
            allowApiFallback: false,
        })
        if (initialSections.length === 0) throw new Error('The team sheet is empty')
        return {
            props: { initialSections },
            revalidate: 60,
        }
    } catch (error) {
        console.warn(
            'Skipping SSR team sheet prefill:',
            error?.message || error
        )
        // On the live site an error keeps the last good page. A build or `next dev` has none to keep.
        if (
            process.env.NODE_ENV === 'production' &&
            process.env.NEXT_PHASE !== 'phase-production-build'
        ) {
            throw error
        }
        return {
            props: { initialSections: [] },
            revalidate: 60,
        }
    }
}

export default function Ourteam({ initialSections = [] }) {
    useFreshScrollTriggers()
    const [sections, setSections] = useState(initialSections)
    const [loading, setLoading] = useState(initialSections.length === 0)
    const [loadError, setLoadError] = useState(false)

    const loadTeam = useCallback(async (hasExistingData) => {
        if (!hasExistingData) {
            setLoading(true)
            setLoadError(false)
        }
        try {
            const freshSections = await fetchTeamSectionsFromSheet({
                timeoutMs: 15000,
                retries: 2,
                allowApiFallback: true,
                forceFresh: true,
            })
            if (freshSections.length > 0) {
                setSections(freshSections)
                writeCachedTeamSections(freshSections)
                setLoadError(false)
            } else if (!hasExistingData) {
                setLoadError(true)
            }
        } catch (error) {
            console.warn(
                'Live team sheet refresh failed:',
                error?.message || error
            )
            if (!hasExistingData) {
                setLoadError(true)
            }
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        let active = true
        let hasExisting = initialSections.length > 0

        if (hasExisting) {
            writeCachedTeamSections(initialSections)
        } else {
            const cached = readCachedTeamSections()
            if (cached && cached.length > 0) {
                setSections(cached)
                setLoading(false)
                hasExisting = true
            }
        }

        const run = async () => {
            if (!active) return
            await loadTeam(hasExisting)
        }
        run()
        return () => {
            active = false
        }
    }, [initialSections, loadTeam])

    return (
        <div className={styles.page}>
            <Seo
                title="Our Team | Anwesha 2027, IIT Patna"
                description="Meet the students of IIT Patna who organise Anwesha 2027: coordinators and sub-coordinators of every committee."
                path="/ourteam"
            />
            <Head>
                <link
                    rel="preconnect"
                    href="https://lh3.googleusercontent.com"
                />
                <link
                    rel="preconnect"
                    href="https://res.cloudinary.com"
                    crossOrigin="anonymous"
                />
            </Head>

            <ScrollThread />
            <TeamHero sections={sections} />

            <div className={styles.sections}>
                {loading && sections.length === 0 && (
                    <div className={`${styles.status} ${styles.waiting}`}>
                        <p>Loading the team…</p>
                    </div>
                )}
                {!loading && loadError && sections.length === 0 && (
                    <div className={styles.status}>
                        <p>
                            The team list didn&apos;t load. Check your
                            connection and try again.
                        </p>
                        <button type="button" onClick={() => loadTeam(false)}>
                            Try again
                        </button>
                    </div>
                )}
                {sections.map((section, index) => (
                    <TeamSection
                        key={section.key}
                        section={section}
                        index={index}
                    />
                ))}
                {sections.length > 0 && (
                    <section className={styles.everyone}>
                        <h2>And many more</h2>
                        <p>
                            Not everyone could be in this picture. If you
                            contributed anything to Anwesha, big or small, you
                            are part of this team.
                        </p>
                    </section>
                )}
            </div>
        </div>
    )
}
