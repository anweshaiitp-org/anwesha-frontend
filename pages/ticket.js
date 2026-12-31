import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import styles from '../styles/ticket.module.css'
import Link from 'next/link'
import QRCode from 'react-qr-code'
import FestTicket from '../components/FestTicket'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

/* ---------- helpers ---------- */

function describeError(kind, serverMessage) {
    switch (kind) {
        case 'no-token':
            return {
                title: 'This link is incomplete',
                message: 'The ticket link is missing its token. Open the link from your ticket email or your Anwesha dashboard.',
                retryable: false,
            }
        case 'not-found':
            return {
                title: 'Ticket not found',
                message: serverMessage || 'We could not find a ticket for this link. It may have been copied incorrectly.',
                retryable: false,
            }
        case 'invalid':
            return {
                title: 'Ticket is not valid',
                message: serverMessage || 'This ticket cannot be used. If you think this is a mistake, contact the Anwesha team with your Anwesha ID.',
                retryable: false,
            }
        case 'expired':
            return {
                title: 'This ticket has expired',
                message: serverMessage || 'This ticket has expired. Check your dashboard.',
                retryable: false,
            }
        case 'closed':
            return {
                title: 'Ticket is not active',
                message: serverMessage || 'This ticket cannot be used for entry.',
                retryable: false,
            }
        case 'rate-limit':
            return {
                title: 'Too many attempts',
                message: 'Please wait a minute and try again.',
                retryable: true,
            }
        case 'server':
            return {
                title: 'Our server had a problem',
                message: 'Your ticket is safe. Please try again in a moment.',
                retryable: true,
            }
        default:
            return {
                title: 'Connection problem',
                message: 'We could not reach the server. Check your internet connection and try again.',
                retryable: true,
            }
    }
}

const kindFromStatus = (status, reason) => {
    if (reason === 'TICKET_EXPIRED') return 'expired'
    if (status === 404) return 'not-found'
    if (status === 410) return 'closed'
    if (status === 400 || status === 401 || status === 403) return 'invalid'
    if (status === 429) return 'rate-limit'
    if (status >= 500) return 'server'
    return 'invalid'
}

const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/* ---------- small UI pieces ---------- */

function TicketSkeleton() {
    return (
        <>
            <div className={styles.passFrame} aria-busy="true">
                <div className={styles.skeleton}>
                    <div className={styles.skLeft}>
                        <span className={`${styles.skBar} ${styles.skLogo}`} />
                        <span className={`${styles.skBar} ${styles.skTitle}`} />
                        <span className={`${styles.skBar} ${styles.skTitleShort}`} />
                        <span className={`${styles.skBar} ${styles.skLine}`} />
                        <span className={`${styles.skBar} ${styles.skLine}`} />
                        <span className={`${styles.skBar} ${styles.skLineShort}`} />
                    </div>
                    <div className={styles.skRight}>
                        <span className={styles.skQr} />
                    </div>
                </div>
            </div>
            <p className={styles.status} role="status" aria-live="polite">
                <span className={styles.spinner} aria-hidden="true" />
                Verifying your ticket…
            </p>
        </>
    )
}

function ErrorPanel({ error, onRetry }) {
    return (
        <div className={styles.errorPanel} role="alert">
            <svg className={styles.errorIcon} viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
                <path d="M24 13v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <circle cx="24" cy="34" r="2.2" fill="currentColor" />
            </svg>
            <h1 className={styles.errorTitle}>{error.title}</h1>
            <p className={styles.errorText}>{error.message}</p>
            <div className={styles.actions}>
                {error.retryable && (
                    <button type="button" className={styles.btnPrimary} onClick={onRetry}>
                        Try again
                    </button>
                )}
                <Link className={styles.btnGhost} href="/">Go to Anwesha</Link>
            </div>
        </div>
    )
}

function TicketDetails({ ticket }) {
    const events = ticket.events || []
    const from = ticket.registered_from || []
    if (!events.length && !from.length) return null
    return (
        <dl className={styles.details}>
            {events.length > 0 && (
                <div>
                    <dt>{events.length === 1 ? 'Event' : 'Events'}</dt>
                    {events.map((event, index) => (
                        <dd key={`${event.event_id}-${index}`}>
                            <span>{event.name || 'Event'}</span>
                            <span>{event.closed ? 'Closed' : event.day ? `Day ${event.day}` : ''}</span>
                        </dd>
                    ))}
                </div>
            )}
            {from.length > 0 && (
                <div>
                    <dt>Registered from</dt>
                    <dd>{from.join(', ')}</dd>
                </div>
            )}
        </dl>
    )
}

/* ---------- page ---------- */

function TicketPage() {
    const router = useRouter()
    const { token } = router.query

    const ticketRef = useRef(null)
    const [ready, setReady] = useState(false)
    const [ticketData, setTicketData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [attempt, setAttempt] = useState(0)
    const [copied, setCopied] = useState(false)
    const [downloading, setDownloading] = useState(false)

    const retry = useCallback(() => setAttempt((n) => n + 1), [])

    const downloadTicket = async () => {
        const canvas = ticketRef.current
        if (!canvas || !ready || downloading) return
        setDownloading(true)
        try {
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
            if (blob) triggerDownload(blob, `anwesha-ticket-${ticketData?.anwesha_id || 'pass'}.png`)
        } catch (err) {
            console.error('[Ticket] Error preparing ticket download:', err)
        } finally {
            setDownloading(false)
        }
    }

    const shareTicket = async () => {
        const shareData = {
            title: 'Anwesha 2k27 Entry Ticket',
            text: `Anwesha Entry Ticket for ${ticketData?.name || 'Ticket holder'}`,
            url: window.location.href,
        }
        if (typeof navigator !== 'undefined' && navigator.share) {
            try {
                await navigator.share(shareData)
            } catch {
                /* cancelled by user */
            }
        } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
            await navigator.clipboard.writeText(window.location.href)
            setCopied(true)
            setTimeout(() => setCopied(false), 2500)
        }
    }

    useEffect(() => {
        if (!router.isReady) return

        if (!token) {
            setLoading(false)
            setTicketData(null)
            setError(describeError('no-token'))
            return
        }

        const controller = new AbortController()

        const resolveTicket = async () => {
            try {
                setLoading(true)
                setError(null)
                setTicketData(null)

                const response = await fetch(
                    `${host}/users/ticket/resolve?token=${encodeURIComponent(token)}`,
                    {
                        method: 'GET',
                        headers: { 'Content-Type': 'application/json' },
                        signal: controller.signal,
                    }
                )

                let data = null
                try {
                    data = await response.json()
                } catch {
                    /* non-JSON body */
                }

                if (!response.ok) {
                    setError(describeError(kindFromStatus(response.status, data?.reason), data?.message))
                    return
                }

                const payload = data?.data || data
                if (!payload || typeof payload !== 'object') {
                    setError(describeError('invalid'))
                    return
                }

                setTicketData(payload)
            } catch (err) {
                if (err.name === 'AbortError') return
                console.error('[Ticket] Error resolving ticket:', err)
                setError(describeError('network'))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        resolveTicket()
        return () => controller.abort()
    }, [router.isReady, token, attempt])

    const showTicket = ticketData && !loading && !error

    return (
        <>
            <Head>
                <title>Entry Ticket | Anwesha 2k27</title>
                <meta name="description" content="Anwesha 2k27 Entry Ticket" />
                <meta name="robots" content="noindex" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <meta name="theme-color" content="#14090f" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@800&family=Poppins:wght@500;600;700&display=swap"
                    rel="stylesheet"
                />
            </Head>

            <main className={styles.page}>
                <header className={styles.header}>
                    <span className={styles.brand}>Anwesha 2k27</span>
                    <span className={styles.brandSub}>IIT Patna</span>
                </header>

                <section className={styles.stage}>
                    {loading && <TicketSkeleton />}

                    {!loading && error && <ErrorPanel error={error} onRetry={retry} />}

                    {showTicket && (
                        <>
                            <div className={styles.verified}>
                                <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                                    <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.18" />
                                    <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Ticket verified
                            </div>

                            <div className={styles.passFrame}>
                                <FestTicket
                                    ref={ticketRef}
                                    onReady={() => setReady(true)}
                                    name={ticketData.name || 'Ticket holder'}
                                    anweshaId={ticketData.anwesha_id || 'N/A'}
                                    college={ticketData.college}
                                    qrToken={token}
                                    validDays={ticketData.valid_days}
                                    accommodation={ticketData.accommodation === true}
                                    team={ticketData.team}
                                    festDays={ticketData.fest_days || []}
                                />
                            </div>

                            {/* The QR on the pass is small on a phone, so it is shown again in full size */}
                            <div className={styles.gateQr}>
                                <QRCode value={token} size={256} level="M" bgColor="#FFFFFF" fgColor="#0B0B10" />
                                <span>Show this at the gate</span>
                            </div>

                            <TicketDetails ticket={ticketData} />

                            <div className={styles.actions}>
                                <button
                                    type="button"
                                    className={styles.btnPrimary}
                                    onClick={downloadTicket}
                                    disabled={downloading || !ready}
                                    style={downloading ? { opacity: 0.75, cursor: 'wait' } : undefined}
                                >
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 8 }} aria-hidden="true">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                    </svg>
                                    {downloading ? 'Preparing Ticket…' : 'Download Ticket'}
                                </button>
                                <button type="button" className={styles.btnGhost} onClick={shareTicket}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 8 }} aria-hidden="true">
                                        <circle cx="18" cy="5" r="3" />
                                        <circle cx="6" cy="12" r="3" />
                                        <circle cx="18" cy="19" r="3" />
                                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                                    </svg>
                                    {copied ? 'Link Copied!' : 'Share Ticket'}
                                </button>
                            </div>

                            <p className={styles.hint}>
                                <strong>* Carry original Aadhaar and college ID card. Soft copies are not allowed for campus entry.</strong>
                                <br />
                                <strong>* Entry is allowed on the given dates only, after 10 AM.</strong>
                            </p>
                        </>
                    )}
                </section>
            </main>
        </>
    )
}

export default TicketPage
