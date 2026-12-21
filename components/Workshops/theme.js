import home from '../../styles/homepage.module.css'
import { cx } from '../Fest/ui'

// Shared look for the workshops page, borrowed from the home and events pages:
// uppercase DM Serif headings, Anavio small-caps subtitles, Laila body text,
// dark see-through panels over the starry background and the ornamental gold button.

export const EDUVITAE_URL = 'https://eduvitae.in/'
export const EDUVITAE_NAME = 'EduVitae Services'

export const SUBTITLE_FONT = "font-['AnavioSmallCapitalsW01-Bold']"
export const BODY_FONT = "font-['Laila',serif]"

export const panelClass = (className) =>
    cx('rounded-lg border border-white/10 bg-black/55 shadow-[0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm', className)

export const ornateButtonClass = (className) => cx(home.sexy_button, home.sexy_button_small, home.hero_cta, className)

export function SectionTitle({ id, title, subtitle, as: Tag = 'h2', className }) {
    return (
        <div className={cx(home.sexy_title, 'mb-10', className)}>
            {/* homepage.module.css sizes `.sexy_title > h2` (50px, 36px on phones) */}
            <Tag id={id} className="font-display uppercase text-white">
                {title}
            </Tag>
            {subtitle && <p className={cx(SUBTITLE_FONT, 'text-center text-lg text-white sm:text-2xl')}>{subtitle}</p>}
        </div>
    )
}
