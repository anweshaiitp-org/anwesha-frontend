import { memo } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { SectionBridge } from './SectionBridge'
import { FOLDS } from './ProfileOverview'

/** Two doors out of the profile: the events page and the workshops page. */
export const ExploreDoors = memo(function ExploreDoors() {
    return (
        <section
            id="explore"
            className={`${styles.chapter} ${styles.chapterExplore}`}
            data-chapter
            aria-labelledby="explore-title"
        >
            <SectionBridge scene="flock" front="#0e1018" />
            <div className={styles.container} data-reveal>
                <div className={styles.sectionHead}>
                    <h2 id="explore-title" className={styles.sectionTitle}>
                        What’s next?
                    </h2>
                </div>
                <div className={styles.doors}>
                    <Link href="/events" className={`${styles.door} ${styles.doorEvents}`}>
                        <span className={styles.doorArt} aria-hidden="true">
                            <i className={styles.doorBeams} />
                            <i className={styles.doorSun} />
                            <img
                                src="/home27/profile/dancer.webp"
                                alt=""
                                className={styles.doorDancer}
                                loading="lazy"
                            />
                            <img
                                src="/home27/hero/passes-crowd-900.webp"
                                alt=""
                                className={styles.doorCrowd}
                                loading="lazy"
                            />
                        </span>
                        <span className={styles.doorText}>
                            <strong>Explore events</strong>
                            <span>Cultural, technical and literary competitions.</span>
                            <b>
                                See all events
                                <ArrowRight size={20} aria-hidden="true" />
                            </b>
                        </span>
                    </Link>
                    <Link href="/workshops" className={`${styles.door} ${styles.doorWorkshops}`}>
                        <span className={styles.doorArt} aria-hidden="true">
                            <i className={styles.doorDisc} />
                            <span className={styles.folding}>
                                {FOLDS.map((shape) => (
                                    <svg key={shape[0][0]} viewBox="0 0 200 200">
                                        {shape.map(([points, fill]) => (
                                            <polygon key={points} points={points} fill={fill} />
                                        ))}
                                    </svg>
                                ))}
                                <img src="/home27/hero/layer-bird.webp" alt="" loading="lazy" />
                            </span>
                        </span>
                        <span className={styles.doorText}>
                            <strong>Join a workshop</strong>
                            <span>Online and on-campus sessions.</span>
                            <b>
                                See all workshops
                                <ArrowRight size={20} aria-hidden="true" />
                            </b>
                        </span>
                    </Link>
                </div>
            </div>
        </section>
    )
})
