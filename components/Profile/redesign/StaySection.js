import { memo } from 'react'
import Link from 'next/link'
import { MapPin, ShieldCheck, Ticket, Users } from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { FEST_DAY_NUMBERS, PAY_LATER_NOTE, STAY_COPY, STAY_VARIANTS, bedGenderNoun, formatINR, stayName } from '../../../lib/fest'
import { SectionBridge } from './SectionBridge'
import { bedsLeft } from '../../../lib/useFestCatalog'

const TIER_MAP = {
    ACCOMMODATION: {
        variant: 'ACCOMMODATION',
        name: STAY_COPY.ACCOMMODATION?.name || 'Accommodation',
        text: STAY_COPY.ACCOMMODATION?.summary || 'A bed on campus, separate for men and women.',
        src: '/home27/profile/stay-hall.webp',
        alt: 'Model of an on-campus hostel hall with beds under string lights',
    },
    BASIC: {
        variant: 'BASIC',
        name: 'Basic stay',
        text: 'A bed in a big shared hall. Separate halls for men and women.',
        src: '/home27/profile/stay-hall.webp',
        alt: 'Model of a shared hall with five beds under string lights',
    },
    PRO: {
        variant: 'PRO',
        name: 'Pro stay',
        text: 'A two-bed room, separate for men and women.',
        src: '/home27/profile/stay-room.webp',
        alt: 'Model of a two-bed room with a bedside lamp and round rug',
    },
}

const FEATURES = [
    { Icon: Ticket, label: 'Book with your pass', detail: 'Or add it later if you already have one.' },
    { Icon: Users, label: 'Separate hostels', detail: 'Allotted by the gender on your profile.' },
    { Icon: ShieldCheck, label: '24/7 security', detail: 'With a hospitality help desk on campus.' },
    { Icon: MapPin, label: 'Walk to every venue', detail: 'Stages, arenas and food courts are close.' },
]

export const BookedStay = memo(function BookedStay({ stay, stayActive, statusLabel }) {
    const tier = TIER_MAP[stay.variant] || TIER_MAP.ACCOMMODATION || TIER_MAP.BASIC
    return (
        <article className={`${styles.notice} ${stayActive ? styles.noticeGood : styles.noticeNeutral}`}>
            <div>
                <h3 className={styles.subTitle}>
                    {stayName(stay.variant, stay.label)}: {statusLabel}
                </h3>
                {stay.room_number ? (
                    <p>
                        Your room is <strong>{stay.room_number}</strong>
                        {stay.room_address ? `, ${stay.room_address}` : ''}
                    </p>
                ) : (
                    stayActive && <p>Your room hasn’t been allotted yet. We’ll email you once it is.</p>
                )}
                {stay.status === 'PAYMENT_DUE' && <p className={styles.small}>{PAY_LATER_NOTE}</p>}
            </div>
            <img src={tier.src} alt={tier.alt} width={150} />
        </article>
    )
})

export function StaySection({
    stay,
    stayActive,
    statusLabel,
    variants = [],
    bedGender,
    loading,
    holdings = 'ready',
    onChoose,
    children,
}) {
    return (
        <section
            id="accommodation"
            className={`${styles.chapter} ${styles.chapterStay}`}
            data-chapter
            aria-labelledby="stay-title"
        >
            <SectionBridge scene="dusk" front="#090b12" />
            <div className={styles.container} data-reveal>
                <div className={styles.sectionHead}>
                    <h2 id="stay-title" className={styles.sectionTitle}>
                        Stay on campus
                    </h2>
                    <Link href="/accommodation" className={styles.btnQuiet}>
                        Stay guide
                    </Link>
                </div>

                {stay && <BookedStay stay={stay} stayActive={stayActive} statusLabel={statusLabel} />}

                {holdings === 'failed' && (
                    <div className={`${styles.notice} mb-5`}>
                        <div>
                            <h3 className={styles.subTitle}>We couldn’t load your stay booking</h3>
                            <p>Refresh before booking, in case you already have a bed.</p>
                        </div>
                    </div>
                )}

                {!stayActive && (
                    <div className={`${styles.stays} ${stay ? 'mt-5' : ''}`}>
                        {(variants.length > 0
                            ? variants.map((offer) => TIER_MAP[offer.variant] || { ...TIER_MAP.ACCOMMODATION, variant: offer.variant, name: stayName(offer.variant, offer.label) })
                            : STAY_VARIANTS.map((v) => TIER_MAP[v] || TIER_MAP.ACCOMMODATION)
                        ).map((tier) => {
                            const offer = variants.find((entry) => entry.variant === tier.variant)
                            const total = offer ? bedsLeft(offer, 'MALE') + bedsLeft(offer, 'FEMALE') : 0
                            const forYou = offer && bedGender ? bedsLeft(offer, bedGender) : null
                            const soldOut = Boolean(offer) && total <= 0
                            const beds =
                                forYou !== null
                                    ? `${forYou} ${bedGenderNoun(bedGender)}’s beds left`
                                    : `${total} beds left`
                            return (
                                <article key={tier.variant} className={styles.stay}>
                                    <div className={styles.stayImage}>
                                        <img src={tier.src} alt={tier.alt} loading="lazy" />
                                    </div>
                                    <div className={styles.stayBody}>
                                        <div>
                                            <h3 className={styles.subTitle}>{tier.name}</h3>
                                            <p>{tier.text}</p>
                                        </div>
                                        <div className={styles.stayFoot}>
                                            {offer ? (
                                                <>
                                                    <div>
                                                        <p className={styles.price}>{formatINR(offer.price)}</p>
                                                        <p className={styles.small}>
                                                            All {FEST_DAY_NUMBERS.length} days,{' '}
                                                            {soldOut ? 'no beds left' : beds}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={styles.btn}
                                                        disabled={soldOut || holdings !== 'ready'}
                                                        onClick={() => onChoose(tier.variant)}
                                                    >
                                                        {soldOut ? 'Sold out' : 'Book a bed'}
                                                    </button>
                                                </>
                                            ) : (
                                                <p className={styles.small}>
                                                    {loading ? 'Checking availability…' : 'Booking opens soon'}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}

                <ul className={styles.features}>
                    {FEATURES.map(({ Icon, label, detail }) => (
                        <li key={label}>
                            <Icon size={22} aria-hidden="true" />
                            <strong>{label}</strong>
                            <span className={styles.small}>{detail}</span>
                        </li>
                    ))}
                </ul>

                {children}
            </div>
        </section>
    )
}
