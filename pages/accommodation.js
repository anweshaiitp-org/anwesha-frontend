import { useContext, useRef } from 'react'
import Seo from '../components/Seo'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ArrowRight, Check, MapPin, ShieldCheck, Ticket, Users } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import MyAccommodation from '../components/Accommodation/MyAccommodation'
import { STAY_RULES } from '../components/Accommodation/StayCards'
import { ExploreDoors } from '../components/Profile/redesign/ExploreDoors'
import { FlightThread, useScrollMotion } from '../components/Profile/redesign/FlightThread'
import { SectionBridge } from '../components/Profile/redesign/SectionBridge'
import { bedsLeft, useFestCatalog } from '../lib/useFestCatalog'
import { STAY_COPY, STAY_DISCLAIMER, STAY_VARIANTS, formatINR, stayName } from '../lib/fest'
import styles from '../styles/profile-redesign.module.css'

const TIER_ART = {
    ACCOMMODATION: {
        src: '/home27/profile/stay-hall.webp',
        alt: 'Model of an on-campus hostel hall with beds under string lights',
    },
    BASIC: {
        src: '/home27/profile/stay-hall.webp',
        alt: 'Model of a shared hall with five beds under string lights',
    },
    PRO: {
        src: '/home27/profile/stay-room.webp',
        alt: 'Model of a two-bed room with a bedside lamp and round rug',
    },
}

const STEPS = [
    {
        num: '01',
        title: 'Pick your fest pass',
        text: 'One pass covers all 3 days of the fest.',
    },
    {
        num: '02',
        title: 'Add accommodation',
        text: 'Your bed is booked for all 3 days at one flat price.',
    },
    {
        num: '03',
        title: 'Pay online',
        text: 'Your bed is confirmed as soon as payment clears, and your stay shows in your profile.',
    },
]

const ARRIVAL = [
    'Every guest needs a valid Anwesha 2027 fest pass.',
    'Carry a government photo ID or your college ID card to the help desk.',
    'Following IIT Patna campus rules is mandatory throughout your stay.',
]

const RULE_ICONS = [Ticket, Users, ShieldCheck, MapPin]

function bedAvailabilityLabel(beds) {
    if (beds === null || beds === undefined) return 'Checking…'
    if (beds <= 0) return 'Sold out'
    if (beds <= 10) return `${beds} left`
    return `${beds} beds`
}

export default function AccommodationPage() {
    const rootRef = useRef(null)
    useScrollMotion(rootRef)

    const router = useRouter()
    const auth = useContext(AuthContext)
    const { loading, stayOpen, passesLive, stayVariants, stayStartingPrice, dateRange } = useFestCatalog()
    const visibleVariants = stayVariants?.length > 0 ? stayVariants.map((v) => v.variant) : STAY_VARIANTS
    const byVariant = new Map((stayVariants || []).map((entry) => [entry.variant, entry]))

    return (
        <>
            <Seo
                title="Accommodation | Anwesha 2027, IIT Patna"
                description="Book an on-campus stay at IIT Patna for all 3 days of Anwesha 2027, together with your fest pass."
                path="/accommodation"
            />

            <div ref={rootRef} className={styles.pageRoot}>
                {/* Hero Scene matching /profile */}
                <header className={styles.scene}>
                    <div className={styles.sky} aria-hidden="true">
                        <img src="/home27/hero/layer-bird.webp" alt="" className={styles.flyby} />
                        <SectionBridge scene="dusk" front="#090b12" className={styles.bridgeHero} />
                    </div>

                    <div className={styles.container}>
                        <div className="max-w-3xl pb-6 pt-4">
                            <h1 className={styles.welcome}>Stay on campus</h1>
                            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#dfe7f2] sm:text-lg">
                                Book a hostel stay inside IIT Patna for all three days of Anwesha 2027
                                {dateRange ? ` (${dateRange})` : ''}. Separate hostels for men and women, allocated by
                                your profile gender.
                            </p>

                            <div className="mt-6 flex flex-wrap items-center gap-3">
                                {stayOpen ? (
                                    <Link href={passesLive ? '/anweshapass#stay' : '/events'} className={styles.btnPrimary}>
                                        <span>
                                            {stayStartingPrice
                                                ? `${passesLive ? 'Book stay' : 'Book with an event'} · from ${formatINR(stayStartingPrice)}`
                                                : passesLive
                                                ? 'Book with your pass'
                                                : 'Book with an event'}
                                        </span>
                                        <ArrowRight size={17} aria-hidden="true" />
                                    </Link>
                                ) : (
                                    <span className={styles.btn} aria-disabled="true">
                                        {loading ? 'Checking stay status…' : 'Stay booking opens soon'}
                                    </span>
                                )}
                                <Link href="/anweshapass#teams" className={styles.btn}>
                                    Contingent &amp; group registration
                                </Link>
                                {auth?.isAuth && (
                                    <Link href="/profile#accommodation" className={styles.btnQuiet}>
                                        View in my profile
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                <main>
                    <FlightThread>
                        {/* Night Grounds Stay Chapter */}
                        <section
                            id="accommodation"
                            className={`${styles.chapter} ${styles.chapterStay}`}
                            data-chapter
                            aria-labelledby="stay-options"
                        >
                            <div className={styles.container} data-reveal>
                                {auth?.isAuth && (
                                    <div className="mb-12">
                                        <MyAccommodation
                                            getAuthHeaders={auth?.getAuthHeaders}
                                            highlightId={
                                                typeof router.query.request === 'string'
                                                    ? router.query.request
                                                    : undefined
                                            }
                                        />
                                    </div>
                                )}

                                <div className={styles.sectionHead}>
                                    <h2 id="stay-options" className={styles.sectionTitle}>
                                        Accommodation
                                    </h2>
                                    <Link href="/anweshapass#passes" className={styles.btnQuiet}>
                                        See fest passes
                                    </Link>
                                </div>

                                {!loading && (
                                    <div className={`${styles.notice} ${styles.noticeNeutral} mb-7`}>
                                        <div>
                                            <h3 className={styles.subTitle}>
                                                {stayOpen ? 'How stays are booked' : 'Stay booking is closed right now'}
                                            </h3>
                                            <p>
                                                {stayOpen
                                                    ? STAY_DISCLAIMER
                                                    : 'Stay booking opens together with fest or event registrations. Check back soon.'}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Two-Column Showcase matching /profile StaySection */}
                                <div className={styles.stays}>
                                    {visibleVariants.map((variant) => {
                                        const data = byVariant.get(variant) || null
                                        const copy = STAY_COPY[variant] || {}
                                        const art = TIER_ART[variant] || TIER_ART.BASIC
                                        const menLeft = data ? bedsLeft(data, 'MALE') : null
                                        const womenLeft = data ? bedsLeft(data, 'FEMALE') : null
                                        const soldOut = Boolean(data) && menLeft <= 0 && womenLeft <= 0

                                        return (
                                            <article key={variant} className={styles.stay}>
                                                <div className={styles.stayImage}>
                                                    <img src={art.src} alt={art.alt} width={220} height={220} />
                                                </div>
                                                <div className={styles.stayBody}>
                                                    <h3 className={styles.subTitle}>
                                                        {stayName(variant, data?.label)}
                                                    </h3>
                                                    <p>{copy.summary}</p>

                                                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                                                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[#dfe7f2]">
                                                            Men: {bedAvailabilityLabel(menLeft)}
                                                        </span>
                                                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[#dfe7f2]">
                                                            Women: {bedAvailabilityLabel(womenLeft)}
                                                        </span>
                                                    </div>

                                                    <div className={styles.stayFoot}>
                                                        {data ? (
                                                            <span className={styles.price}>
                                                                {formatINR(data.price)} <small>all 3 days</small>
                                                            </span>
                                                        ) : (
                                                            <span className={styles.small}>
                                                                {loading ? 'Loading price…' : 'Price announced soon'}
                                                            </span>
                                                        )}
                                                        {stayOpen && !soldOut && (
                                                            <Link href={passesLive ? '/anweshapass#stay' : '/events'} className={styles.btnPrimary}>
                                                                Book {stayName(variant, data?.label)}
                                                            </Link>
                                                        )}
                                                        {soldOut && <span className={styles.tag}>Sold out</span>}
                                                    </div>
                                                </div>
                                            </article>
                                        )
                                    })}
                                </div>

                                {/* 3-Step Guide (Paper card) + Rules & Arrival */}
                                <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
                                    <div
                                        className="rounded-2xl p-6 shadow-[0_18px_36px_rgba(0,0,0,0.35)] sm:p-7"
                                        style={{ background: 'var(--paper)', color: 'var(--ink)' }}
                                    >
                                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0b6f7d]">
                                            How it works
                                        </p>
                                        <h2 className="mt-1 font-['Jaro',Impact,sans-serif] text-3xl font-normal leading-tight text-[#14213d]">
                                            Book a bed in three steps
                                        </h2>

                                        <ol className="mt-5 space-y-4">
                                            {STEPS.map((step) => (
                                                <li
                                                    key={step.num}
                                                    className="flex items-start gap-3.5 border-t border-[#14213d]/15 pt-4 first:border-t-0 first:pt-0"
                                                >
                                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff8a2b] text-xs font-bold text-[#14213d] ring-2 ring-[#14213d]">
                                                        {step.num}
                                                    </span>
                                                    <div>
                                                        <strong className="block text-base text-[#14213d]">
                                                            {step.title}
                                                        </strong>
                                                        <span className="mt-0.5 block text-sm leading-relaxed text-[#4f5b70]">
                                                            {step.text}
                                                        </span>
                                                    </div>
                                                </li>
                                            ))}
                                        </ol>

                                        <p className="mt-5 border-t border-[#14213d]/15 pt-4 text-sm leading-relaxed text-[#4f5b70]">
                                            Already have a pass? Add a stay on its own from the passes page. Coming with
                                            your college contingent? Your leader books passes and stays for everyone from
                                            the leader portal.
                                        </p>

                                        <div className="mt-5 flex flex-wrap gap-3">
                                            {stayOpen && (
                                                <Link href="/anweshapass#stay" className={styles.btnPrimary}>
                                                    <span>Book with your pass</span>
                                                    <ArrowRight size={17} aria-hidden="true" />
                                                </Link>
                                            )}
                                            <Link href="/anweshapass#teams" className={styles.btn}>
                                                Contingent &amp; group
                                            </Link>
                                        </div>
                                    </div>

                                    <div className="space-y-8">
                                        <div>
                                            <h2 className={styles.subTitle}>Good to know</h2>
                                            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                                                {STAY_RULES.map((rule, idx) => {
                                                    const Icon = rule.icon || RULE_ICONS[idx % RULE_ICONS.length]
                                                    return (
                                                        <li
                                                            key={rule.title}
                                                            className="flex items-start gap-3.5 rounded-xl border border-white/15 bg-black/25 p-4 backdrop-blur-sm"
                                                        >
                                                            <span
                                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff8a2b]/20 text-[#ff8a2b]"
                                                                aria-hidden="true"
                                                            >
                                                                <Icon size={18} />
                                                            </span>
                                                            <div>
                                                                <strong className="block text-sm text-white">
                                                                    {rule.title}
                                                                </strong>
                                                                <span className="mt-0.5 block text-xs leading-relaxed text-[#dfe7f2]">
                                                                    {rule.text}
                                                                </span>
                                                            </div>
                                                        </li>
                                                    )
                                                })}
                                            </ul>
                                        </div>

                                        <div>
                                            <h2 className={styles.subTitle}>Before you arrive</h2>
                                            <ul className={styles.checklist}>
                                                {ARRIVAL.map((item) => (
                                                    <li key={item}>
                                                        <div className={styles.checkRow}>
                                                            <span
                                                                className={`${styles.checkMark} ${styles.checkMarkDone}`}
                                                                aria-hidden="true"
                                                            >
                                                                <Check size={14} strokeWidth={3} />
                                                            </span>
                                                            <span className={styles.checkLabel}>{item}</span>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <ExploreDoors />
                    </FlightThread>
                </main>
            </div>
        </>
    )
}
