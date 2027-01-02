import styles from '../../styles/aboutUs.module.css'
import AboutSection from './AboutSection'
import { SinceStamp } from './Decorations'
import YearRoll from './YearRoll'

const INTRO_PARAGRAPHS = [
    "Anwesha is the Annual Socio-Cultural and Management Festival of the Indian Institute of Technology Patna. Symbolizing the quest for creativity, grandeur, and excellence, the festival was inaugurated by Bihar Chief Minister Nitish Kumar in 2010. Since its inception, it has grown across 15 editions into one of East India's largest and most anticipated youth festivals, witnessing participation from across the country every year.",
    'Over three days, Anwesha hosts a diverse lineup of events spanning music, dance, fashion, dramatics, fine arts, and literature, alongside management contests, gaming, workshops, and social initiatives. The festival has also featured notable guest appearances, including actor Vicky Kaushal. Its flagship Pronites combine live concerts, classical performances, and stand-up comedy, having hosted acclaimed artists such as KK, Amit Trivedi, Sanam, Euphoria, The Local Train, and Dr. Kumar Vishwas, along with recent headliners Armaan Malik, Darshan Raval, Nikhita Gandhi, and Chaar Diwaari.',
    "Now entering its 16th edition, Anwesha'27 welcomes students and artists from across India back to IIT Patna.",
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
