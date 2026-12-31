import legal from '../../styles/legal-document.module.css'
import styles from '../../styles/aboutUs.module.css'
import AboutSection from './AboutSection'
import { CollageWindow } from './CollageArt'
import { Lanterns, Lens, Radio, SoundWave } from './Decorations'

const [CULTURE, SUSTAINABLE, ROOTS, TECH] = [
    {
        heading: 'Expanding the cultural landscape & nurturing independent talent',
        bullets: [
            'We strive to expand the entire cultural landscape by introducing unconventional or less-explored forms of art and culture, such as graffiti & mural art, indie cinema, spoken word, calligraphy and much more.',
            'With the expanding music palette of Indian audiences after the internet arrived, Anwesha 2027 is at the converging point to introduce independent music and art at college festivals.',
        ],
    },
    {
        heading: 'Creating a sustainable fest',
        bullets: [
            'As a major festival with massive footfall, we are aware of the enormous resource consumption and consequent waste generated throughout this festival. Anwesha\u201927 shall focus on bringing a sustainable lifestyle & culture to the mainstream.',
            'This is a major concern for us, and thus we will be adopting a zero-waste model for our festival.',
        ],
    },
    {
        heading: 'Connecting back to our roots',
        bullets: [
            'Anwesha values the role our local artisans, craftsmen and others play in our community. Our vision at Anwesha is a fest for everybody - one that embraces the lesser privileged gems of society.',
            'The folk culture in Bihar is immense - from Madhubani to Yampuri, Jat-Jatin to bamboo & pottery craft; we would be delighted to accommodate it all in Anwesha 2k27.',
        ],
    },
    {
        heading: 'Entering unexplored domains: tech & innovation',
        bullets: [
            'Being a premier technological institute of the nation, technology and innovation run in our blood. Thus we are on a constant quest for cutting edge technology to be integrated into our fest.',
            'We are embarking on a journey to bring you the future through exciting concepts like the Metaverse, NFTs, and a festival passport.',
        ],
    },
]

// Parts of the collage shown on the film strip
const FRAMES = [
    [0.02, 0.4, 0.21, 0.3],
    [0.56, 0.48, 0.21, 0.3],
    [0.02, 0.7, 0.21, 0.3],
    [0.29, 0.38, 0.29, 0.415],
    [0.64, 0.2, 0.21, 0.3],
    [0.74, 0.55, 0.26, 0.371],
]

const points = ({ bullets }) => (
    <ul>
        {bullets.map((text) => (
            <li key={text}>{text}</li>
        ))}
    </ul>
)

export default function InitiativesSection({ active }) {
    return (
        <div className={styles.initiatives}>
            <p className={legal.ribbon}>
                <span>Initiatives</span>
            </p>

            <div className={styles.culture}>
                <div className={styles.stage} data-zone data-tilt>
                    <CollageWindow
                        crop={[0.02, 0.33, 0.56, 0.4]}
                        className={styles.stageWindow}
                        label="Theatre and concert stages at the fest"
                    >
                        <i className={styles.beam} />
                        <i className={styles.beam} />
                        <i className={styles.beam} />
                    </CollageWindow>
                    <Radio />
                </div>
                <AboutSection id="culture" look="ledger" heading={CULTURE.heading} active={active}>
                    {points(CULTURE)}
                </AboutSection>
            </div>

            <SoundWave />

            <div className={`${styles.row} ${styles.artFirst}`}>
                <div className={styles.bloom} data-zone data-tilt>
                    <CollageWindow
                        crop={[0.075, 0.02, 0.34, 0.604]}
                        className={styles.bloomWindow}
                        label="A statue with a lily in bloom"
                    />
                    <Lens />
                </div>
                <AboutSection id="sustainable" look="file" heading={SUSTAINABLE.heading} active={active}>
                    {points(SUSTAINABLE)}
                </AboutSection>
            </div>

            <div className={`${styles.row} ${styles.fair}`}>
                <Lanterns />
                <AboutSection id="roots" look="letter" heading={ROOTS.heading} active={active}>
                    {points(ROOTS)}
                </AboutSection>
                <div className={styles.camp} data-tilt>
                    <CollageWindow
                        crop={[0.7, 0.5, 0.3, 0.38]}
                        className={styles.tent}
                        label="Artists painting in open tents"
                    />
                </div>
            </div>

            <div className={styles.tech}>
                <div className={styles.film} data-strip data-zone aria-hidden="true">
                    <div className={styles.reel}>
                        {FRAMES.map((crop) => (
                            <CollageWindow key={crop.join()} crop={crop} className={styles.frame} />
                        ))}
                    </div>
                </div>
                <AboutSection id="tech" look="bare" heading={TECH.heading} active={active}>
                    {points(TECH)}
                </AboutSection>
            </div>
        </div>
    )
}
