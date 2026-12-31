import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'react-qr-code'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import FestTicket from '../FestTicket'
import { festStyles } from '../FestPage'
import styles from './ProfilePage.module.css'

const tokenOf = (link) =>
    new URLSearchParams(link.slice(link.indexOf('?') + 1)).get('token') || ''

/** The same ticket as on the ticket page, drawn from the answer of the server. */
export default function Ticket({ link }) {
    const token = tokenOf(link)
    const canvasRef = useRef(null)
    const [ticket, setTicket] = useState(null)
    const [failure, setFailure] = useState('')
    const [attempt, setAttempt] = useState(0)
    const [drawn, setDrawn] = useState(false)
    const onReady = useCallback(() => setDrawn(true), [])

    useEffect(() => {
        const controller = new AbortController()
        setFailure('')
        api.get('/users/ticket/resolve', {
            auth: false,
            query: { token },
            signal: controller.signal,
        }).then((result) => {
            if (result.aborted) return
            if (result.ok) setTicket(result.data?.data || result.data)
            else setFailure(result.message || 'We could not load your ticket.')
        })
        return () => controller.abort()
    }, [token, attempt])

    const download = () =>
        canvasRef.current?.toBlob((blob) => {
            if (!blob) {
                toast.error('Could not save the ticket. Please try again.')
                return
            }
            const url = URL.createObjectURL(blob)
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = `anwesha-ticket-${
                ticket.anwesha_id || 'pass'
            }.png`
            anchor.click()
            setTimeout(() => URL.revokeObjectURL(url), 1500)
        }, 'image/png')

    if (failure)
        return (
            <div className={styles.ticketNote} role="alert">
                <p>{failure}</p>
                <button
                    type="button"
                    className={festStyles.button}
                    onClick={() => setAttempt((count) => count + 1)}
                >
                    Try again
                </button>
            </div>
        )

    return (
        <div className={styles.ticket}>
            <div className={styles.picture} data-tilt aria-busy={!drawn}>
                {ticket && (
                    <FestTicket
                        ref={canvasRef}
                        name={ticket.name}
                        anweshaId={ticket.anwesha_id}
                        college={ticket.college}
                        qrToken={token}
                        validDays={ticket.valid_days}
                        accommodation={ticket.accommodation === true}
                        team={ticket.team}
                        festDays={ticket.fest_days || []}
                        onReady={onReady}
                    />
                )}
            </div>
            {/* The code on the ticket is small on a phone, so it is shown again in full size */}
            <div className={styles.gate}>
                <QRCode
                    value={token}
                    size={240}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0B0B10"
                    title="QR code of your ticket"
                />
                <b>Show this at the gate</b>
            </div>
            <div className={styles.ticketSide}>
                <p>
                    Bring your original Aadhaar card and college ID card. Photos
                    of them are not accepted at the gate.
                </p>
                <button
                    type="button"
                    className={festStyles.button}
                    disabled={!drawn}
                    onClick={download}
                >
                    Download ticket
                </button>
                <p className={styles.mine}>
                    This ticket is only for you. Do not share the QR code.
                </p>
            </div>
        </div>
    )
}
