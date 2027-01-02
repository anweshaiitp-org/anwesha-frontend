import { useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { AuthContext } from '../components/authContext'
import { useCatalogAutoRefresh, useFestCatalog } from '../lib/useFestCatalog'
import useFestMe, { leaderMemberships } from '../lib/useFestMe'
import CheckoutStatus from '../components/Passes/CheckoutStatus'
import DotField from '../components/Passes/DotField'
import GroupBooking from '../components/Passes/GroupBooking'
import GuestChoice from '../components/Passes/GuestChoice'
import Lineup from '../components/Passes/Lineup'
import NightsHero from '../components/Passes/NightsHero'
import PassPurchase from '../components/Passes/PassPurchase'
import PassesFaq from '../components/Passes/PassesFaq'
import TeamsSection from '../components/Passes/TeamsSection'
import usePassCheckout from '../components/Passes/usePassCheckout'
import useFreshScrollTriggers from '../components/Home/shared/useFreshScrollTriggers'
import styles from '../components/Passes/Passes.module.css'

const PAGE_URL = 'https://anwesha.iitp.ac.in/anweshapass'
const PAGE_TITLE = 'Fest Passes & College Registration | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    'One pass for Anwesha 2027 at IIT Patna, 5 to 7 February: all three Pronite nights. Book together in a group of up to 10 and pay less.'
const OG_IMAGE = 'https://anwesha.iitp.ac.in/og-image.jpg'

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

export default function AnweshaPassPage() {
    const auth = useContext(AuthContext)
    const fest = useFestCatalog()
    const { me, loading: meLoading, reload: reloadMe } = useFestMe()
    const [guestOpen, setGuestOpen] = useState(false)
    const checkout = usePassCheckout({ fest, me, meLoading, reloadMe, basePath: '/anweshapass', onSignedOut: () => setGuestOpen(true) })

    useFreshScrollTriggers()
    // "Drop soon" turns live by itself when the sale opens
    useCatalogAutoRefresh(!checkout.packageOpen)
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

            <div className={styles.page}>
                <DotField />
                <NightsHero fest={fest} checkout={checkout} />
                <TeamsSection memberships={leaderMemberships(me)} />
                <PassPurchase checkout={checkout} fest={fest}>
                    <CheckoutStatus checkout={checkout} />
                </PassPurchase>
                <GroupBooking checkout={checkout} fest={fest} profile={auth?.state?.user} />
                <Lineup />
                <PassesFaq fest={fest} />
                <GuestChoice open={guestOpen && !checkout.isAuth} onClose={() => setGuestOpen(false)} loginHref={checkout.loginHref} hasGroups={fest.hasGroups} />
            </div>
        </>
    )
}
