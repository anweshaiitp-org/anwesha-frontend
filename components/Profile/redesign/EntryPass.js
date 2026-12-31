import { memo } from 'react'
import Link from 'next/link'
import QRCode from 'react-qr-code'
import { RefreshCw } from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { FEST_DAY_NUMBERS, PAY_LATER_NOTE, describeDays, formatINR, passName } from '../../../lib/fest'

const SOURCE_LABEL = {
    WEBSITE: 'Bought on the website',
    GROUP: 'Booked by your group leader',
    CONTINGENT: 'Booked by your contingent leader',
}

const STATUS_LABEL = {
    ACTIVE: 'Active',
    PAYMENT_DUE: 'Active, pay later',
}

// holdings: whether we know what this student already owns ('loading', 'failed' or 'ready')
const EMPTY_TITLE = {
    loading: 'Checking your pass…',
    failed: 'Your pass didn’t load',
    ready: 'No fest pass yet',
}

export const EntryPass = memo(function EntryPass({
    anweshaId,
    pass,
    passActive,
    source,
    qrToken,
    ticketLink,
    ticketNote,
    isRefreshing,
    lastSynced,
    onRefresh,
    onGetPass,
    offers = [],
    holdings = 'ready',
}) {
    const validDays = (pass?.valid_days || []).map(Number)

    return (
        <div className={`${styles.pass} ${qrToken ? '' : styles.passNoQr}`}>
            <div className={styles.passBody}>
                <div>
                    <h3 className={styles.passTitle}>
                        {pass ? passName(pass.tier, pass.label) : EMPTY_TITLE[holdings]}
                    </h3>
                    {pass ? (
                        <p className={styles.passMeta}>
                            {STATUS_LABEL[pass.status] || String(pass.status || '').replace(/_/g, ' ')}
                            {validDays.length > 0 && `. Valid ${describeDays(validDays).replace(/^All/, 'all')}`}
                            {source && `. ${SOURCE_LABEL[source] || source}`}
                        </p>
                    ) : (
                        <p className={styles.passMeta}>
                            {holdings === 'failed' &&
                                'We couldn’t check whether you have a pass. Refresh before buying one.'}
                            {holdings === 'loading' && 'This takes a few seconds.'}
                            {holdings === 'ready' &&
                                'A pass unlocks concerts, couture runway, and amphitheatre nights.'}
                            {holdings === 'ready' &&
                                offers.length > 0 &&
                                ` On sale now: ${offers
                                    .map((offer) => `${passName(offer.tier, offer.label)} ${formatINR(offer.price)}`)
                                    .join(', ')}.`}
                        </p>
                    )}
                    {validDays.length > 0 && (
                        <ul className={styles.days} aria-label="Valid days">
                            {FEST_DAY_NUMBERS.map((day) => {
                                const valid = validDays.includes(day)
                                return (
                                    <li key={day} className={valid ? undefined : styles.dayOff}>
                                        Day {day}
                                        {!valid && <span className="sr-only"> not included</span>}
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                    {pass?.status === 'PAYMENT_DUE' && <p className={styles.passMeta}>{PAY_LATER_NOTE}</p>}
                    {!qrToken && ticketNote && <p className={styles.passMeta}>{ticketNote}</p>}
                </div>

                <div className={styles.actions}>
                    {ticketLink && (
                        <Link href={ticketLink} className={styles.btnPrimary}>
                            View ticket
                        </Link>
                    )}
                    {passActive ? (
                        <Link href="/anweshapass#passes" className={ticketLink ? styles.btn : styles.btnPrimary}>
                            Pass details
                        </Link>
                    ) : (
                        holdings === 'ready' && (
                            <button
                                type="button"
                                className={ticketLink ? styles.btn : styles.btnPrimary}
                                onClick={onGetPass}
                            >
                                Get a pass
                            </button>
                        )
                    )}
                    <button type="button" className={styles.btnQuiet} onClick={onRefresh} disabled={isRefreshing}>
                        <RefreshCw size={16} aria-hidden="true" className={isRefreshing ? 'animate-spin' : undefined} />
                        Refresh
                    </button>
                    {lastSynced && <span className={styles.small}>{lastSynced}</span>}
                </div>
            </div>

            {qrToken && (
                <div className={`${styles.passQr} ${styles.passQrReady}`}>
                    <div className={styles.qrImage}>
                        <div role="img" aria-label="Gate entry QR code">
                            <QRCode value={qrToken} size={172} bgColor="#FFFFFF" fgColor="#000000" level="L" />
                        </div>
                    </div>
                    <p className={styles.small}>
                        Show this at Gate 1 and fest checkpoints.
                        <br />
                        {anweshaId}
                    </p>
                </div>
            )}
        </div>
    )
})
