import Image from 'next/image'
import { FaStar } from 'react-icons/fa'
import { lowestFee } from '../../lib/workshops'
import { formatINR } from '../../lib/fest'
import { Skeleton } from '../Fest/festive'
import { cx } from '../Fest/ui'
import { MarbleButton } from '../Home/shared/HomePrimitives'
import { BODY_FONT, EDUVITAE_NAME, EDUVITAE_URL, SUBTITLE_FONT } from './theme'

// Lives in public/assets, the same folder as the starry background, which already loads fine in production.
const LOGO_SRC = '/assets/eduvitae-logo.png'

export function EduVitaeLogoLink({ className, size = 'md' }) {
    const large = size === 'lg'
    return (
        <a
            href={EDUVITAE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${EDUVITAE_NAME} website (opens in a new tab)`}
            className={cx(
                // The logo has black lettering, so it sits on a light plate to stay readable over the night sky.
                'inline-flex items-center justify-center rounded-md bg-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-1 ring-white/20 transition hover:shadow-[0_0_0_2px_#F2E279,0_8px_24px_rgba(0,0,0,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2E279] focus-visible:ring-offset-2 focus-visible:ring-offset-black',
                large ? 'px-5 py-3' : 'px-4 py-2.5',
                className
            )}
        >
            <Image
                src={LOGO_SRC}
                alt={`${EDUVITAE_NAME} logo`}
                width={978}
                height={409}
                // Serve the PNG as-is instead of through Next's /_next/image optimizer
                unoptimized
                className={cx('h-auto', large ? 'w-56 sm:w-64' : 'w-40 sm:w-48')}
            />
        </a>
    )
}

function Facts({ catalog }) {
    const fee = lowestFee(catalog.workshops)
    const limit = catalog.selectionLimit
    const parts = ['2-day programs', 'Online & offline']
    if (!catalog.loading) parts.push(limit === 1 ? 'One workshop per person' : `Up to ${limit} per person`)
    if (!catalog.loading && fee !== null) parts.push(fee > 0 ? `From ${formatINR(fee)}` : 'Free workshops available')

    return (
        <p className={cx(BODY_FONT, 'mt-6 flex min-h-[1.75rem] flex-wrap items-center justify-center gap-x-3 gap-y-1 text-base text-[#e6e2d8]')}>
            {parts.map((part, index) => (
                <span key={part} className="inline-flex items-center gap-3">
                    {index > 0 && (
                        <span aria-hidden="true" className="text-[#F2E279]">
                            <FaStar size={10} />
                        </span>
                    )}
                    {part}
                </span>
            ))}
            {catalog.loading && <Skeleton className="h-5 w-32" />}
        </p>
    )
}

export default function WorkshopsHero({ catalog }) {
    return (
        <header className="flex flex-col items-center pt-8 text-center sm:pt-16">
            <p className={cx(SUBTITLE_FONT, 'text-sm font-bold uppercase tracking-[0.2em] text-[#5eead4] sm:text-lg')}>Anwesha 2027 · IIT Patna</p>
            <h1 className="mt-3 font-['DM_Serif_Display',serif] text-5xl font-normal uppercase leading-none text-[#ecfdf5] [text-shadow:0_4px_40px_rgba(0,0,0,0.6)] sm:text-7xl lg:text-8xl">
                Workshops
            </h1>
            <p className={cx(SUBTITLE_FONT, 'mt-4 text-lg font-bold uppercase tracking-[0.12em] text-[#99f6e4] sm:text-2xl')}>Two days of hands-on learning</p>

            <p className={cx(BODY_FONT, 'mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#e6e2d8] sm:text-lg')}>
                Join live online from anywhere or attend in person at IIT Patna. Pick your workshops, choose a mode for each, and register in minutes.
            </p>

            <Facts catalog={catalog} />

            <div className="mt-10 flex flex-col items-center gap-3">
                <p className={cx(SUBTITLE_FONT, 'text-sm uppercase tracking-[0.2em] text-[#c9c2d0]')}>Workshops conducted by</p>
                <EduVitaeLogoLink />
            </div>

            <div className="mt-10 flex w-full justify-center">
                <MarbleButton href="#workshops" size="lg">
                    Browse workshops
                </MarbleButton>
            </div>
        </header>
    )
}
