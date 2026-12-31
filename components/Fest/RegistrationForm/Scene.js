import { memo } from 'react'
import Image from 'next/image'
import styles from './RegistrationForm.module.css'

const CUTOUTS = {
    group: { src: '/home27/hero/passes-crowd-900.webp', width: 300, height: 281, className: styles.crowd },
    event: { src: '/home27/hero/layer-dancer.webp', width: 215, height: 220, className: styles.dancer },
    leader: { src: '/home27/hero/passes-statue.webp', width: 260, height: 249, className: styles.statue },
}
CUTOUTS.member = CUTOUTS.leader

/** Night turns into dawn behind the bird. The CSS variable --p (0 to 1) says how far the form is. */
function Scene({ type }) {
    const cutout = CUTOUTS[type]
    const picture = cutout && (
        <Image src={cutout.src} alt="" width={cutout.width} height={cutout.height} priority className={`${styles.cutout} ${cutout.className}`} />
    )
    return (
        <div className={styles.sky} aria-hidden="true">
            <svg className={styles.thread} viewBox="0 0 1280 900" preserveAspectRatio="none" fill="none">
                <path
                    d="M-10 470C110 380 200 400 320 455S520 440 640 330 1000 60 1290 150"
                    pathLength="1"
                    stroke="#ffe9cf"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            <div className={styles.sun} />
            {type !== 'event' && picture}
            <svg className={styles.hills} viewBox="0 0 1280 270" preserveAspectRatio="none">
                <path d="M0 120C150 30 300 60 430 130S760 190 900 90 1180 40 1280 90V270H0z" fill="#0a9aa6" />
                <path d="M0 170C120 90 260 90 400 170S700 230 860 150 1150 100 1280 150V270H0z" fill="#ef0f7e" />
                <path d="M0 170C120 90 260 90 400 170S700 230 860 150 1150 100 1280 150" fill="none" stroke="#ffa31a" strokeWidth="9" />
                <path d="M0 190C170 140 280 160 420 210S760 250 930 190 1180 160 1280 190V270H0z" fill="#6a1fb0" />
                <path d="M0 206C170 156 280 176 420 226S760 266 930 206 1180 176 1280 206" fill="none" stroke="#a24be0" strokeWidth="3" />
                <path d="M0 240C200 190 380 215 560 243S960 250 1280 222V270H0z" fill="#1b0c3b" />
            </svg>
            {/* The dancer stands on the hills, the other two behind them */}
            {type === 'event' && picture}
            <div className={styles.shade} />
        </div>
    )
}

// Nothing here changes while someone types
export default memo(Scene)
