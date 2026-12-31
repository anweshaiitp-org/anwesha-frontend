import { memo, useEffect, useRef, useState } from 'react'
import QRCode from 'react-qr-code'
import { Check, Copy, RotateCw } from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { AvatarArtwork } from './ProfileArtwork'
import { clamp, createLoop, prefersStill } from './motion'

/** A real pendulum: drag it, brush past it or scroll the page and it swings until it settles. */
function useSwing(ref) {
    useEffect(() => {
        const badge = ref.current
        if (prefersStill()) return undefined
        const limit = window.innerWidth < 641 ? 14 : 40 // A phone has no room for a wide swing
        let angle = limit * 0.42
        let speed = 0
        let held = null
        let lastScroll = window.scrollY

        const loop = createLoop((seconds) => {
            if (!held) {
                speed += (-26 * angle - 1.5 * speed) * seconds
                angle = clamp(angle + speed * seconds, limit)
            }
            badge.style.transform = `rotate(${angle.toFixed(2)}deg)`
            const moving = Boolean(held) || Math.abs(angle) > 0.05 || Math.abs(speed) > 0.1
            if (!moving) badge.style.transform = ''
            return moving
        })

        // Where the pointer sits as an angle around the top of the strap
        const angleAt = (event) => {
            const box = badge.parentElement.getBoundingClientRect()
            const down = Math.max(60, event.clientY - box.top)
            return (Math.atan2(box.left + box.width / 2 - event.clientX, down) * 180) / Math.PI
        }
        const onDown = (event) => {
            if (event.button || event.target.closest('button')) return
            held = { offset: angle - angleAt(event), at: event.timeStamp }
            badge.setPointerCapture(event.pointerId)
            loop.wake()
        }
        const onMove = (event) => {
            if (held) {
                const next = clamp(held.offset + angleAt(event), limit)
                speed = clamp(((next - angle) * 1000) / Math.max(8, event.timeStamp - held.at), 160)
                held.at = event.timeStamp
                angle = next
            } else if (event.pointerType === 'mouse') {
                speed = clamp(speed - event.movementX * 0.35, 60)
                loop.wake()
            }
        }
        const onUp = () => {
            held = null
        }
        const onScroll = () => {
            speed = clamp(speed + (window.scrollY - lastScroll) * 0.12, 70)
            lastScroll = window.scrollY
            if (lastScroll < 900) loop.wake()
        }

        badge.addEventListener('pointerdown', onDown)
        badge.addEventListener('pointermove', onMove)
        badge.addEventListener('pointerup', onUp)
        badge.addEventListener('pointercancel', onUp)
        window.addEventListener('scroll', onScroll, { passive: true })
        loop.wake()
        return () => {
            loop.stop()
            badge.removeEventListener('pointerdown', onDown)
            badge.removeEventListener('pointermove', onMove)
            badge.removeEventListener('pointerup', onUp)
            badge.removeEventListener('pointercancel', onUp)
            window.removeEventListener('scroll', onScroll)
        }
    }, [ref])
}

/** The student's photo, name and Anwesha ID on a lanyard. Turns over to the gate QR once the server has issued one. */
export const HangingIdCard = memo(function HangingIdCard({ name, anweshaId, photoUrl, passLabel, qrToken, copied, onCopyId }) {
    const [showQr, setShowQr] = useState(false)
    const swingRef = useRef(null)
    const hasQr = Boolean(qrToken)
    useSwing(swingRef)

    useEffect(() => {
        if (!hasQr && showQr) setShowQr(false)
    }, [hasQr, showQr])

    return (
        <section className={styles.badge} aria-label="Festival ID card">
            <div ref={swingRef} className={styles.badgeSwing}>
                <div className={styles.strap} aria-hidden="true" />
                <div className={`${styles.idInner} ${hasQr && showQr ? styles.idTurned : ''}`}>
                    <div className={styles.idFront}>
                        <div className={styles.idArt} aria-hidden="true" />
                        <div className={styles.idPhoto}>
                            <AvatarArtwork customUrl={photoUrl} size={128} alt={`${name || 'Your'} profile photo`} />
                        </div>
                        <div className={styles.idText}>
                            <p className={styles.idName}>{name || 'Participant'}</p>
                            <p className={styles.idNumber}>
                                {anweshaId || 'ID not issued yet'}
                                {anweshaId && (
                                    <button
                                        type="button"
                                        onClick={onCopyId}
                                        aria-label={copied ? 'Anwesha ID copied' : 'Copy Anwesha ID'}
                                    >
                                        {copied ? (
                                            <Check size={17} aria-hidden="true" />
                                        ) : (
                                            <Copy size={17} aria-hidden="true" />
                                        )}
                                    </button>
                                )}
                            </p>
                            {passLabel && <p>{passLabel}</p>}
                            {hasQr && (
                                <button type="button" className={styles.idFlip} onClick={() => setShowQr(true)}>
                                    <RotateCw size={14} aria-hidden="true" />
                                    <span>Show gate QR</span>
                                </button>
                            )}
                        </div>
                    </div>
                    {hasQr && (
                        <div className={styles.idBack}>
                            <div className={styles.idQr} role="img" aria-label="Gate entry QR code">
                                <QRCode value={qrToken} size={196} bgColor="#FFFFFF" fgColor="#000000" level="L" />
                            </div>
                            <div className={styles.idText}>
                                <h2>Gate QR</h2>
                                <p>Show this at Gate 1 and fest checkpoints.</p>
                            </div>
                            <button type="button" className={styles.idFlip} onClick={() => setShowQr(false)}>
                                <RotateCw size={14} aria-hidden="true" />
                                <span>Show ID side</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    )
})
