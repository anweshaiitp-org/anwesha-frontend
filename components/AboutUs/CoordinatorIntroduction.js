import styles from '../../styles/aboutUs.module.css'
import AboutSection from './AboutSection'
import { SinceStamp } from './Decorations'
import YearRoll from './YearRoll'

const INTRO_PARAGRAPHS = [
    "Anwesha is the Annual Socio-Cultural-Management Extravaganza of Indian Institute of Technology Patna. The name Anwesha symbolizes, the quest for grandeur, opulence, creativity and perfection. Since its inception in 2010, it has turned out to be one of east India's biggest and most anticipated youth festivals, witnessing participation from all over the country. Anwesha puts forth an unparalleled multitude of events, meticulously fashioned to suit the interests of the computer geeks, gaming freaks, music and dance maniacs. The cultural delight of the fest, pro-nites, share the glamour of iconic rock bands, serenity of classical art forms and amusement of comedy shows.",
    "Anwesha 2027 is envisioned to be an innovative and cultural uplifting festival of togetherness in not just the state or region, but the whole nation. We have reimagined the lens through which we understand culture and celebration, deriving the cornerstones for this year's edition that shall drive forward our festival.",
]

export default function CoordinatorIntroduction({ active }) {
    return (
        <div className={`${styles.row} ${styles.intro}`}>
            <div className={styles.paper} data-zone data-tilt>
                <AboutSection id="coordinators" look="card" heading={<YearRoll />} active={active}>
                    {INTRO_PARAGRAPHS.map((text) => (
                        <p key={text}>{text}</p>
                    ))}
                </AboutSection>
            </div>
            <div className={styles.show} data-zone data-tilt aria-hidden="true">
                <div className={styles.sun}>
                    <img src="/home27/hero/passes-crowd-900.webp" alt="" loading="lazy" />
                </div>
                <SinceStamp />
            </div>
        </div>
    )
}
