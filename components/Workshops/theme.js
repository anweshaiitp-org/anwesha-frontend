import { cx } from '../Fest/ui'

// Shared look for the workshops page, matching the Anwesha '27 Home Page:
// DM Serif Display uppercase headings, Cinzel subtitles, Lisu Bosa body text,
// deep midnight-navy glass panels, and the marble-textured pill button.

export const EDUVITAE_URL = 'https://eduvitae.in/'
export const EDUVITAE_NAME = 'EduVitae Services'

export const SUBTITLE_FONT = "font-['Cinzel',serif]"
export const BODY_FONT = "font-['Lisu_Bosa','Cormorant_Garamond',serif]"

export const panelClass = (className) =>
    cx(
        'rounded-2xl border border-[rgba(45,212,191,0.28)] bg-[rgba(6,28,34,0.82)] shadow-[0_18px_44px_rgba(0,0,0,0.5)] backdrop-blur-md',
        className
    )

export function SectionTitle({ id, title, subtitle, as: Tag = 'h2', className }) {
    return (
        <div className={cx('mb-10 flex flex-col items-center text-center', className)}>
            <Tag
                id={id}
                className="font-['DM_Serif_Display',serif] text-4xl font-normal uppercase tracking-tight text-[#ecfdf5] sm:text-5xl"
            >
                {title}
            </Tag>
            {subtitle && (
                <p className={cx(SUBTITLE_FONT, 'mt-2 text-center text-base font-bold uppercase tracking-[0.14em] text-[#5eead4] sm:text-xl')}>
                    {subtitle}
                </p>
            )}
        </div>
    )
}
