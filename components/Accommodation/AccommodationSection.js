import Link from 'next/link'
import styles from '../../styles/homepage.module.css'
import { formatINR } from '../../lib/fest'
import { useFestCatalog } from '../../lib/useFestCatalog'
import StayCards, { StayRules } from './StayCards'

const cn = (...classes) => classes.filter(Boolean).join(' ')

export default function AccommodationSection() {
    const { loading, stayOpen, stayVariants, stayStartingPrice } = useFestCatalog()

    return (
        <section aria-labelledby="accommodation-heading" className="relative z-10 w-full overflow-hidden px-5 py-16 font-sans sm:px-8 sm:py-24">
            <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[560px] w-[min(1100px,130%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_50%_50%,rgba(147,51,234,0.14),transparent_65%)] blur-2xl"
            />
            <div className={styles.sexy_title}>
                <h2 id="accommodation-heading" className="font-display">
                    Stay on Campus
                </h2>
                <h3>Basic &amp; Pro stays inside IIT Patna, for all 3 days</h3>
            </div>

            <div className="mx-auto mt-10 grid w-full max-w-6xl gap-10 sm:mt-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
                <div className="flex flex-col gap-6">
                    <p className="max-w-2xl text-base leading-relaxed text-[#e6e2d8] sm:text-lg">
                        Travelling in for Anwesha? Book a bed right on campus together with your fest pass.
                        <strong className="font-semibold text-white"> Basic</strong> is a shared hall and
                        <strong className="font-semibold text-white"> Pro</strong> is a two-bed room, both separate for men and women.
                    </p>

                    <StayCards variants={stayVariants} loading={loading} />

                    <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
                        {stayOpen ? (
                            <Link href="/anweshapass#stay" className={cn(styles.sexy_button, styles.sexy_button_small, styles.hero_cta)}>
                                Book with your pass
                            </Link>
                        ) : (
                            <button type="button" disabled className={cn(styles.sexy_button, styles.sexy_button_small, styles.cta_disabled)}>
                                Booking opens soon
                            </button>
                        )}
                        <p className="max-w-xs text-center text-sm text-[#c9bfd4] sm:text-left">
                            {loading
                                ? 'Checking availability…'
                                : stayOpen && stayStartingPrice !== null
                                ? `From ${formatINR(stayStartingPrice)} for all 3 days. Beds are limited and go fast.`
                                : 'Stays open together with fest passes. Watch this space.'}
                        </p>
                    </div>
                </div>

                <StayRules className="self-start" />
            </div>
        </section>
    )
}
