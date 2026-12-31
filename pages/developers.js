import Seo from '../components/Seo'
import { useEffect, useState } from 'react'
import DevelopersStage from '../components/Developers/DevelopersStage'
import { fetchTeamSectionsFromSheet } from '../lib/teamSheet'

const webTeamOf = (sections) =>
    sections.find((section) => section.key === 'web')?.members || []

export async function getStaticProps() {
    try {
        const sections = await fetchTeamSectionsFromSheet({
            timeoutMs: 8000,
            retries: 0,
            allowApiFallback: false,
        })
        return {
            props: { initialMembers: webTeamOf(sections) },
            revalidate: 60,
        }
    } catch (error) {
        console.warn('Skipping developers prefill:', error?.message || error)
        return { props: { initialMembers: [] }, revalidate: 60 }
    }
}

export default function DevelopersPage({ initialMembers }) {
    const [members, setMembers] = useState(initialMembers)

    // Only when the sheet was unreachable while the page was being built
    useEffect(() => {
        if (initialMembers.length > 0) return undefined
        let active = true
        fetchTeamSectionsFromSheet({ retries: 2 })
            .then((sections) => active && setMembers(webTeamOf(sections)))
            .catch((error) =>
                console.warn('Team sheet unavailable:', error?.message || error)
            )
        return () => {
            active = false
        }
    }, [initialMembers])

    return (
        <>
            <Seo
                title="Developers | Anwesha 2027, IIT Patna"
                description="Meet the Web &amp; App Development team of Anwesha 2027, IIT Patna."
                path="/developers"
            />
            <DevelopersStage members={members} />
        </>
    )
}
