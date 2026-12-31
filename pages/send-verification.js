import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { Mail } from 'lucide-react'
import { toast } from 'react-toastify'
import {
    AuthAlert,
    AuthBackToLogin,
    AuthButton,
    AuthField,
    AuthLayout,
    AuthStatusSpinner,
    authShellStyles,
} from '../components/UserRegister-Login/AuthShell'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const MAX_EMAILS = 3
const WINDOW_MS = 30 * 60 * 1000 // matches backend: 30 minutes
const COOLDOWN_MS = 60 * 1000 // 60s between sends (UI only)

const EMPTY_RECORD = { count: 0, windowStart: 0, cooldownUntil: 0 }
const storageKey = (email) => `verify-email-record:${email.toLowerCase()}`

const loadRecord = (email) => {
    try {
        const raw = window.localStorage.getItem(storageKey(email))
        if (!raw) return { ...EMPTY_RECORD }
        const rec = { ...EMPTY_RECORD, ...JSON.parse(raw) }
        // Window expired -> reset the counter (keep nothing)
        if (rec.windowStart && Date.now() - rec.windowStart >= WINDOW_MS) {
            return { ...EMPTY_RECORD }
        }
        return rec
    } catch {
        return { ...EMPTY_RECORD }
    }
}

const saveRecord = (email, rec) => {
    try {
        window.localStorage.setItem(storageKey(email), JSON.stringify(rec))
    } catch {
        /* storage unavailable, ignore */
    }
}

const SendVerification = () => {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [isValidating, setIsValidating] = useState(true)
    const [record, setRecord] = useState({ ...EMPTY_RECORD })
    const [now, setNow] = useState(Date.now())

    // Read email strictly from the URL query
    useEffect(() => {
        if (!router.isReady) return

        const raw = router.query.email
        const queryEmail = Array.isArray(raw) ? raw[0] : raw

        if (queryEmail) {
            setEmail(queryEmail)
            setRecord(loadRecord(queryEmail))
            setIsValidating(false)
        } else {
            toast.error('No email provided. Redirecting...', {
                position: 'top-right',
                theme: 'light',
                autoClose: 2000,
            })
            router.push('/userRegister')
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query.email])

    // One ticking clock drives the cooldown and the 30-minute window
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [])

    // When the 30-minute window ends, reset the counter
    useEffect(() => {
        if (
            email &&
            record.windowStart &&
            now - record.windowStart >= WINDOW_MS
        ) {
            const fresh = { ...EMPTY_RECORD }
            setRecord(fresh)
            saveRecord(email, fresh)
        }
    }, [now, record.windowStart, email])

    const update = (next) => {
        setRecord(next)
        saveRecord(email, next)
    }

    const attemptsLeft = Math.max(0, MAX_EMAILS - record.count)
    const limitReached = attemptsLeft === 0
    const cooldown = Math.max(0, Math.ceil((record.cooldownUntil - now) / 1000))
    const emailSent = record.count > 0
    const minutesLeft = record.windowStart
        ? Math.max(1, Math.ceil((record.windowStart + WINDOW_MS - now) / 60000))
        : 30
    const disabled = loading || limitReached || cooldown > 0

    const handleResend = async (e) => {
        e.preventDefault()

        if (!email) {
            toast.error('Email address is missing.', {
                position: 'top-right',
                theme: 'light',
            })
            return
        }
        if (disabled) return

        setLoading(true)

        try {
            const response = await fetch(`${host}/auth/resend-verification`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email_id: email }),
            })

            const data = await response.json().catch(() => ({}))
            setLoading(false)

            const t = Date.now()
            const message = data.message || ''

            if (response.status === 200) {
                const count = record.count + 1
                const next = {
                    count,
                    windowStart: record.windowStart || t,
                    cooldownUntil: count >= MAX_EMAILS ? 0 : t + COOLDOWN_MS,
                }
                update(next)
                toast.success(
                    'Verification email sent! Check your inbox and spam folder.',
                    {
                        position: 'top-right',
                        theme: 'light',
                    }
                )
            } else if (response.status === 429) {
                // Backend's per-user limit message vs. the generic IP rate limiter
                if (/limit exceeded|30 minutes/i.test(message)) {
                    update({
                        count: MAX_EMAILS,
                        windowStart: record.windowStart || t,
                        cooldownUntil: 0,
                    })
                    toast.error(
                        'You have used all 3 verification emails. Please try again after 30 minutes.',
                        { position: 'top-right', theme: 'light' }
                    )
                } else {
                    update({ ...record, cooldownUntil: t + COOLDOWN_MS })
                    toast.error(
                        message ||
                            'Too many requests. Please wait a minute and try again.',
                        {
                            position: 'top-right',
                            theme: 'light',
                        }
                    )
                }
            } else if (
                response.status === 400 &&
                /already verified/i.test(message)
            ) {
                toast.info(
                    'Your email is already verified. Redirecting to login...',
                    {
                        position: 'top-right',
                        theme: 'light',
                        autoClose: 2000,
                    }
                )
                setTimeout(() => router.push('/userLogin'), 2000)
            } else if (response.status === 404) {
                toast.error('Account not found. Please register again.', {
                    position: 'top-right',
                    theme: 'light',
                })
            } else {
                toast.error(
                    message || 'Failed to send email. Please try again.',
                    {
                        position: 'top-right',
                        theme: 'light',
                    }
                )
            }
        } catch (err) {
            setLoading(false)
            toast.error('Network error. Check your connection.', {
                position: 'top-right',
                theme: 'light',
            })
        }
    }

    const buttonLabel = limitReached
        ? 'Limit reached'
        : cooldown > 0
        ? `Resend in ${cooldown}s`
        : emailSent
        ? 'Resend email'
        : 'Send email'

    return (
        <>
            <Head>
                <title>Verify your email - Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <AuthLayout
                title="Verify your email"
                subtitle="One click in your inbox and your account is ready."
                cardTitle={emailSent ? 'Check your inbox' : 'Get your link'}
                cardSubtitle={
                    emailSent
                        ? 'We sent a verification link. It is valid for 15 minutes. Look in the spam folder too.'
                        : `We will send a verification link to this address. You can ask for up to ${MAX_EMAILS} emails every 30 minutes.`
                }
                progress={emailSent ? 1 : 0.5}
            >
                {isValidating ? (
                    <AuthStatusSpinner label="Loading…" />
                ) : (
                    <>
                        {limitReached && (
                            <AuthAlert variant="warning">
                                You have used all {MAX_EMAILS} verification
                                emails. Try again in about {minutesLeft} minute
                                {minutesLeft === 1 ? '' : 's'}.
                            </AuthAlert>
                        )}
                        <form
                            className={authShellStyles.form}
                            onSubmit={handleResend}
                        >
                            <AuthField
                                id="email"
                                type="email"
                                label="Email address"
                                icon={Mail}
                                value={email}
                                readOnly
                                hint={
                                    limitReached
                                        ? null
                                        : `Emails left: ${attemptsLeft} of ${MAX_EMAILS}`
                                }
                            />
                            <AuthButton
                                loading={loading}
                                loadingLabel="Sending"
                                disabled={disabled}
                            >
                                {buttonLabel}
                            </AuthButton>
                        </form>
                        <div className={authShellStyles.footerLinks}>
                            <AuthBackToLogin label="Already verified? Log in" />
                        </div>
                    </>
                )}
            </AuthLayout>
        </>
    )
}

export default SendVerification
