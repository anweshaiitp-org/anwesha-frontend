import { useContext } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import MyAccommodation from '../components/Accommodation/MyAccommodation'
import StayCards, { StayRules } from '../components/Accommodation/StayCards'
import { GlassCard, GoldText, LiveBadge, SectionIntro } from '../components/Fest/festive'
import { Alert, ButtonLink, Eyebrow, PageShell } from '../components/Fest/ui'
import { formatINR } from '../lib/fest'
import { useFestCatalog } from '../lib/useFestCatalog'

const STEPS = [
    { title: 'Pick a fest pass', text: 'Choose 1, 2 or all 3 days. Every pass includes Day 3.' },
    { title: 'Add a Basic or Pro stay', text: 'Every stay covers all 3 days at one flat price.' },
    { title: 'Pay online', text: 'Your bed is confirmed as soon as payment clears, and your stay shows in your profile.' },
]

const ARRIVAL = [
    'Every guest needs a valid Anwesha 2027 fest pass.',
    'Carry a government photo ID or your college ID card to the help desk.',
    'Following IIT Patna campus rules is mandatory throughout your stay.',
]

export default function AccommodationPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const { loading, stayOpen, stayVariants, stayStartingPrice } = useFestCatalog()

    return (
        <>
            <Head>
                <title>Accommodation | Anwesha 2027, IIT Patna</title>
                <meta
                    name="description"
                    content="Book a Basic or Pro on-campus stay at IIT Patna for all 3 days of Anwesha 2027, together with your fest pass."
                />
            </Head>

            <PageShell width="max-w-6xl">
                <header className="text-center">
                    <Eyebrow>Anwesha 2027 · IIT Patna</Eyebrow>
                    <h1 className="mt-5 font-display text-5xl text-[#f7f0fa] motion-safe:animate-rise-in sm:text-6xl">
                        Stay on <GoldText>Campus</GoldText>
                    </h1>
                    <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#d8cbe2] sm:text-base">
                        Basic and Pro stays right inside IIT Patna for all three days of Anwesha, booked together with your fest pass.
                    </p>
                    {!loading && stayOpen && (
                        <p className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm text-[#e9ddf0]">
                            <LiveBadge label="Booking open" className="px-3 py-1 text-[11px]" />
                            {stayStartingPrice !== null && <span>From {formatINR(stayStartingPrice)} for all 3 days</span>}
                        </p>
                    )}
                </header>

                <div className="mt-12 space-y-16">
                    {auth?.isAuth && (
                        <MyAccommodation
                            getAuthHeaders={auth?.getAuthHeaders}
                            highlightId={typeof router.query.request === 'string' ? router.query.request : undefined}
                        />
                    )}

                    <section aria-labelledby="stay-options">
                        <SectionIntro
                            id="stay-options"
                            eyebrow="Choose your stay"
                            title="Basic or Pro"
                            description="Beds are allotted by gender and are limited, so book early."
                        />
                        <StayCards variants={stayVariants} loading={loading} />
                        {!loading && !stayOpen && (
                            <Alert tone="gold" className="mt-4">
                                Stay booking opens together with fest passes. Check back soon.
                            </Alert>
                        )}
                    </section>

                    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                        <section aria-labelledby="how-to-book">
                            <SectionIntro id="how-to-book" eyebrow="How it works" title="Book a bed in three steps" />
                            <ol className="space-y-3">
                                {STEPS.map((step, index) => (
                                    <li key={step.title}>
                                        <GlassCard className="flex items-start gap-4 p-5">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(145deg,#F2E279,#d4af4e)] font-bold text-[#1c1023]">
                                                {index + 1}
                                            </span>
                                            <span>
                                                <span className="block font-semibold text-[#f3ecf7]">{step.title}</span>
                                                <span className="block text-sm text-[#c3b5cd]">{step.text}</span>
                                            </span>
                                        </GlassCard>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-5 text-sm leading-relaxed text-[#c3b5cd]">
                                Already have a pass? Add a stay on its own from the passes page. Coming with your college contingent? Your leader books passes
                                and stays for everyone from the leader portal.
                            </p>
                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                {stayOpen ? (
                                    <ButtonLink href="/anweshapass#stay" size="lg">
                                        Book with your pass
                                        <ArrowRight size={18} aria-hidden="true" />
                                    </ButtonLink>
                                ) : (
                                    <span
                                        className="inline-flex cursor-not-allowed items-center justify-center rounded-xl bg-white/10 px-6 py-3 font-semibold text-[#c3b5cd]"
                                        aria-disabled="true"
                                    >
                                        Booking opens soon
                                    </span>
                                )}
                                <ButtonLink href="/anweshapass#teams" variant="secondary" size="lg">
                                    Contingent &amp; group registration
                                </ButtonLink>
                            </div>
                        </section>

                        <aside className="space-y-8" aria-label="Stay rules">
                            <div>
                                <h2 className="mb-4 font-display text-2xl text-[#f7f0fa]">Good to know</h2>
                                <StayRules />
                            </div>
                            <div>
                                <h2 className="mb-4 font-display text-2xl text-[#f7f0fa]">Before you arrive</h2>
                                <ul className="space-y-2.5">
                                    {ARRIVAL.map((rule) => (
                                        <li key={rule} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#d8cbe2]">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                                            {rule}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </aside>
                    </div>
                </div>
            </PageShell>
        </>
    )
}
