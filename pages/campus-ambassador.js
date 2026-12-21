import { useCallback, useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { AuthContext } from '../components/authContext'
import { hasValidStoredToken, loginUrl } from '../lib/api'
import { HOW_TO_EARN, fetchCaDashboard, fetchCaProfile, fetchCaRewards, fetchCaSubmissions, formatDate } from '../lib/campusAmbassador'
import { Alert, ButtonLink, ErrorBlock, Eyebrow, LoadingBlock, PageShell, Panel, SectionHeading, cx } from '../components/Fest/ui'
import ApplyPanel from '../components/CampusAmbassador/ApplyPanel'
import Overview from '../components/CampusAmbassador/Overview'
import SubmitWork from '../components/CampusAmbassador/SubmitWork'
import MySubmissions from '../components/CampusAmbassador/MySubmissions'
import Leaderboard from '../components/CampusAmbassador/Leaderboard'

const PAGE_URL = 'https://anwesha.iitp.ac.in/campus-ambassador'
const PAGE_TITLE = 'Campus Ambassador | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    'Represent Anwesha 2027 at your college. Refer friends, promote the fest online and offline, bring in sponsors, and climb the leaderboard for rewards.'

const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'submit', label: 'Submit work' },
    { id: 'history', label: 'My submissions' },
    { id: 'leaderboard', label: 'Leaderboard' },
]

function HowToEarn() {
    return (
        <Panel>
            <SectionHeading title="How you earn points" />
            <ul className="grid gap-3 sm:grid-cols-2">
                {HOW_TO_EARN.map((item) => (
                    <li key={item.title} className="rounded-xl border border-white/10 p-4">
                        <div className="flex items-baseline justify-between gap-3">
                            <p className="font-semibold text-[#f3ecf7]">{item.title}</p>
                            <span className="shrink-0 text-sm font-bold text-[#e7c165]">{item.points}</span>
                        </div>
                        <p className="mt-1 text-sm text-[#c3b5cd]">{item.detail}</p>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}

function Hero({ children }) {
    return (
        <div className="mb-8 space-y-4">
            <Eyebrow>Campus Ambassador Program</Eyebrow>
            <h1 className="font-display text-4xl text-[#f3ecf7] sm:text-5xl">Bring Anwesha to your campus</h1>
            <p className="max-w-2xl text-[#c3b5cd]">{PAGE_DESCRIPTION}</p>
            {children}
        </div>
    )
}

export default function CampusAmbassadorPage() {
    const auth = useContext(AuthContext)
    const [mounted, setMounted] = useState(false)
    // { status: 'loading' | 'none' | 'error' | 'ready', profile, dashboard, rewards, submissions, error }
    const [ca, setCa] = useState({ status: 'loading' })
    const [tab, setTab] = useState('overview')
    const [tick, setTick] = useState(0)

    useEffect(() => setMounted(true), [])
    const signedIn = mounted && (Boolean(auth?.token) || hasValidStoredToken())
    const user = auth?.state?.user || null

    useEffect(() => {
        if (!signedIn) return undefined
        let active = true
        ;(async () => {
            const profileRes = await fetchCaProfile()
            if (!active) return
            if (profileRes.status === 404) return setCa({ status: 'none' })
            if (!profileRes.ok) return setCa({ status: 'error', error: profileRes.message })
            const profile = profileRes.data.data
            if (profile.status !== 'APPROVED') return setCa({ status: 'ready', profile })

            const [dashboardRes, rewardsRes, submissionsRes] = await Promise.all([fetchCaDashboard(), fetchCaRewards(), fetchCaSubmissions()])
            if (!active) return
            setCa({
                status: 'ready',
                profile,
                dashboard: dashboardRes.ok ? dashboardRes.data.data : null,
                rewards: rewardsRes.ok ? rewardsRes.data : null,
                submissions: submissionsRes.ok ? submissionsRes.data.data : null,
                partialError: [dashboardRes, rewardsRes, submissionsRes].find((r) => !r.ok)?.message || '',
            })
        })()
        return () => {
            active = false
        }
    }, [signedIn, tick])

    const reload = useCallback(() => setTick((t) => t + 1), [])

    const renderBody = () => {
        if (!mounted) return <LoadingBlock />

        if (!signedIn) {
            return (
                <>
                    <Hero>
                        <div className="flex flex-wrap gap-3">
                            <ButtonLink href={loginUrl('/campus-ambassador')} size="lg">
                                Log in to apply
                            </ButtonLink>
                            <ButtonLink href="/userRegister" variant="secondary" size="lg">
                                Create an account
                            </ButtonLink>
                        </div>
                    </Hero>
                    <div className="space-y-6">
                        <HowToEarn />
                        <Leaderboard limit={10} />
                    </div>
                </>
            )
        }

        if (ca.status === 'loading') return <LoadingBlock label="Loading your ambassador profile…" />
        if (ca.status === 'error') return <ErrorBlock message={ca.error} onRetry={reload} />

        if (ca.status === 'none') {
            return (
                <>
                    <Hero />
                    <div className="space-y-6">
                        <ApplyPanel defaultCollege={user?.college_name || user?.collage_name || ''} onApplied={reload} />
                        <HowToEarn />
                    </div>
                </>
            )
        }

        const { profile } = ca

        if (profile.status === 'PENDING') {
            return (
                <>
                    <Hero />
                    <div className="space-y-6">
                        <Alert tone="warning" title="Your application is under review">
                            You applied on {formatDate(profile.created_at)} from {profile.college_name}. We will let you know once it is reviewed. Check back here for your
                            referral code.
                        </Alert>
                        <HowToEarn />
                    </div>
                </>
            )
        }

        if (profile.status === 'REJECTED') {
            return (
                <>
                    <Hero />
                    <div className="space-y-6">
                        <Alert tone="danger" title="Your application was not approved">
                            You can update your details and apply again.
                        </Alert>
                        <ApplyPanel reapply defaultCollege={profile.college_name} onApplied={reload} />
                    </div>
                </>
            )
        }

        return (
            <>
                <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Eyebrow>Campus Ambassador</Eyebrow>
                        <h1 className="mt-3 font-display text-3xl text-[#f3ecf7] sm:text-4xl">Hi {user?.full_name?.split(' ')[0] || 'there'}</h1>
                        <p className="text-sm text-[#c3b5cd]">
                            {profile.college_name}, {profile.state}
                        </p>
                    </div>
                </div>

                <div className="mb-6 flex gap-1 overflow-x-auto border-b border-white/10" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => setTab(t.id)}
                            className={cx(
                                'whitespace-nowrap border-b-2 px-4 pb-3 text-sm font-semibold transition',
                                tab === t.id ? 'border-[#e7c165] text-[#e7c165]' : 'border-transparent text-[#9c8aa8] hover:text-[#f3ecf7]'
                            )}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {ca.partialError && (
                    <Alert tone="warning" className="mb-6">
                        Some details could not be loaded: {ca.partialError}
                    </Alert>
                )}

                {tab === 'overview' && <Overview profile={profile} dashboard={ca.dashboard} rewards={ca.rewards} />}
                {tab === 'submit' && (
                    <div className="space-y-6">
                        <SubmitWork onSubmitted={reload} />
                        <HowToEarn />
                    </div>
                )}
                {tab === 'history' && <MySubmissions submissions={ca.submissions} />}
                {tab === 'leaderboard' && <Leaderboard highlightUserId={profile.user_id} />}
            </>
        )
    }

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
            </Head>
            <PageShell width="max-w-6xl">{renderBody()}</PageShell>
        </>
    )
}
