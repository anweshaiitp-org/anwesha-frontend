import { useEffect } from 'react'
import Head from 'next/head'
import { useFestCatalog } from '../lib/useFestCatalog'
import useFestMe, { leaderMemberships } from '../lib/useFestMe'
import AadharUploadModal from '../components/Fest/AadharUploadModal'
import { SectionIntro, Skeleton } from '../components/Fest/festive'
import { ErrorBlock, PageShell } from '../components/Fest/ui'
import CheckoutStatus from '../components/Passes/CheckoutStatus'
import DayTimeline from '../components/Passes/DayTimeline'
import HubHero from '../components/Passes/HubHero'
import PassPurchase from '../components/Passes/PassPurchase'
import PassesFaq from '../components/Passes/PassesFaq'
import TeamsSection from '../components/Passes/TeamsSection'
import usePassCheckout from '../components/Passes/usePassCheckout'

const PAGE_URL = 'https://anwesha.iitp.ac.in/anweshapass'
const PAGE_TITLE = 'Fest Passes, Stays & College Registration | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    'Get your Anwesha 2027 fest pass for 1, 2 or all 3 days at IIT Patna, add a Basic or Pro campus stay, or register your college as a contingent or group.'
const OG_IMAGE = 'https://anwesha.iitp.ac.in/newanweshalogo.svg?v=2027'

function useHashScroll(ready) {
    useEffect(() => {
        if (!ready) return undefined
        const id = decodeURIComponent(window.location.hash.slice(1))
        if (!id) return undefined
        const frame = window.requestAnimationFrame(() => {
            const target = document.getElementById(id)
            if (!target) return
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
        })
        return () => window.cancelAnimationFrame(frame)
    }, [ready])
}

function DaysSection({ fest }) {
    return (
        <section id="days" aria-labelledby="days-title" className="scroll-mt-28">
            <SectionIntro
                id="days-title"
                eyebrow="The line-up"
                title="Fest days"
                description="Every pass includes Day 3. Pick how many days you want before it."
            />
            {fest.loading ? (
                <div className="grid gap-5 md:grid-cols-3" aria-hidden="true">
                    {[0, 1, 2].map((key) => (
                        <Skeleton key={key} className="h-48 w-full rounded-2xl" />
                    ))}
                </div>
            ) : (
                <DayTimeline days={fest.festDays} passes={fest.passes} />
            )}
        </section>
    )
}

export default function AnweshaPassPage() {
    const fest = useFestCatalog()
    const { me, loading: meLoading, reload: reloadMe } = useFestMe()
    const checkout = usePassCheckout({ fest, me, meLoading, reloadMe, basePath: '/anweshapass' })
    const failed = Boolean(fest.error) && !fest.catalog

    useHashScroll(!fest.loading)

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

            <PageShell width="max-w-6xl">
                <HubHero fest={fest} />

                <div className="mt-10 space-y-16 sm:mt-14 sm:space-y-24">
                    <CheckoutStatus checkout={checkout} />

                    {failed ? (
                        <ErrorBlock title="Could not load passes" message={fest.error} onRetry={fest.refresh} />
                    ) : (
                        <>
                            <DaysSection fest={fest} />
                            <PassPurchase checkout={checkout} fest={fest} />
                        </>
                    )}

                    <TeamsSection memberships={leaderMemberships(me)} />
                    <PassesFaq fest={fest} />
                </div>
            </PageShell>

            <AadharUploadModal
                open={checkout.aadharOpen}
                onClose={checkout.closeAadhar}
                onUploaded={checkout.handleAadharUploaded}
                description="Passes need an Aadhaar card on file for entry verification. Upload it once and we will continue your checkout."
            />
        </>
    )
}
