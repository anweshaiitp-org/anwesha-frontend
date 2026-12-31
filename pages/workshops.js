import { useEffect } from 'react'
import Head from 'next/head'
import { useMyWorkshops, useWorkshopCatalog } from '../lib/useWorkshops'
import { ErrorBlock } from '../components/Fest/ui'
import { SectionFrameMarks } from '../components/Home/shared/HomePrimitives'
import WorkshopCatalog from '../components/Workshops/WorkshopCatalog'
import WorkshopOrderStatus from '../components/Workshops/WorkshopOrderStatus'
import WorkshopRegistration from '../components/Workshops/WorkshopRegistration'
import WorkshopsHero from '../components/Workshops/WorkshopsHero'
import useWorkshopRegistration from '../components/Workshops/useWorkshopRegistration'



const PAGE_URL = 'https://anwesha.iitp.ac.in/workshops'
const PAGE_TITLE = 'Workshops | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    'Register for 2-day workshops at Anwesha 2027, IIT Patna. Learn AI, cyber security, web development, robotics, data science and more, online or offline.'
const OG_IMAGE = 'https://anwesha.iitp.ac.in/og-image.jpg'

const smoothScroll = (target) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function useHashScroll(ready) {
    useEffect(() => {
        if (!ready) return undefined
        const id = decodeURIComponent(window.location.hash.slice(1))
        if (!id) return undefined
        const frame = window.requestAnimationFrame(() => {
            const target = document.getElementById(id)
            if (target) smoothScroll(target)
        })
        return () => window.cancelAnimationFrame(frame)
    }, [ready])
}

export default function WorkshopsPage() {
    const catalog = useWorkshopCatalog()
    const mine = useMyWorkshops()
    const registration = useWorkshopRegistration({ catalog, mine })
    const failed = Boolean(catalog.error) && catalog.workshops.length === 0
    const { confirmed } = registration

    useHashScroll(!catalog.loading)

    useEffect(() => {
        if (!confirmed) return undefined
        const frame = window.requestAnimationFrame(() => {
            const target = document.getElementById('workshop-checkout')
            if (target) smoothScroll(target)
        })
        return () => window.cancelAnimationFrame(frame)
    }, [confirmed])

    return (
        <>
            <Head>
                <title>{PAGE_TITLE}</title>
                <meta name="description" content={PAGE_DESCRIPTION} />
                <link rel="canonical" href={PAGE_URL} key="canonical" />
                <meta property="og:type" content="website" key="og:type" />
                <meta property="og:url" content={PAGE_URL} key="og:url" />
                <meta property="og:title" content={PAGE_TITLE} key="og:title" />
                <meta property="og:description" content={PAGE_DESCRIPTION} key="og:description" />
                <meta property="og:image" content={OG_IMAGE} key="og:image" />
                <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
                <meta name="twitter:title" content={PAGE_TITLE} key="twitter:title" />
                <meta name="twitter:description" content={PAGE_DESCRIPTION} key="twitter:description" />
            </Head>

            <div
                className="relative min-h-screen overflow-x-clip text-[#e6f7f4]"
                style={{
                    background:
                        'radial-gradient(ellipse 68% 42% at 50% 6%, rgba(20, 184, 166, 0.24) 0%, transparent 62%), radial-gradient(ellipse 52% 40% at 20% 28%, rgba(13, 148, 136, 0.28) 0%, transparent 68%), radial-gradient(ellipse 46% 36% at 82% 72%, rgba(15, 118, 110, 0.22) 0%, transparent 68%), linear-gradient(180deg, #041518 0%, #07242a 48%, #020d10 100%)',
                }}
            >
                <SectionFrameMarks />
                <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-28 sm:px-6">
                    <WorkshopsHero catalog={catalog} />

                    <div className="mt-16 space-y-24 sm:mt-20 sm:space-y-32">
                        <WorkshopOrderStatus registration={registration} registrations={mine.registrations} />

                        {failed ? (
                            <ErrorBlock title="Could not load workshops" message={catalog.error} onRetry={catalog.refresh} />
                        ) : (
                            <>
                                <WorkshopCatalog catalog={catalog} registration={registration} />
                                {!catalog.loading && catalog.workshops.length > 0 && <WorkshopRegistration registration={registration} />}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
