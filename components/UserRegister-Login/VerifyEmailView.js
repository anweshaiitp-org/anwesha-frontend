import React, { useEffect, useRef, useState } from 'react'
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
} from './AuthShell'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/

export default function VerifyEmailView({ mode = 'query' }) {
    const router = useRouter()
    const [status, setStatus] = useState('checking') // 'checking' | 'verifying' | 'success' | 'error' | 'missing_token'
    const [message, setMessage] = useState('')
    const [resendEmail, setResendEmail] = useState('')
    const [resendLoading, setResendLoading] = useState(false)
    const [resendFeedback, setResendFeedback] = useState(null)
    const verificationAttempted = useRef(false)
    const redirectTimerRef = useRef(null)

    useEffect(() => {
        return () => {
            if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
        }
    }, [])

    const verifyToken = async (tokenToVerify) => {
        if (!tokenToVerify) {
            setStatus('missing_token')
            setMessage(
                'Verification token is missing. Please check the link from your email or request a new one below.'
            )
            return
        }

        setStatus('verifying')

        try {
            const response = await fetch(
                `${host}/auth/verify/${encodeURIComponent(tokenToVerify)}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                }
            )

            const data = await response.json().catch(() => ({}))

            if (response.status === 200 || data.success) {
                const successMsg = data.message || 'Email verified successfully!'
                setStatus('success')
                setMessage(successMsg)
                toast.success(successMsg, {
                    position: 'top-right',
                    autoClose: 3000,
                    theme: 'dark',
                })
                redirectTimerRef.current = setTimeout(() => {
                    router.push('/userLogin')
                }, 3000)
            } else {
                const errorMsg =
                    data.message || 'Email verification failed or the link has expired.'
                setStatus('error')
                setMessage(errorMsg)
                toast.error(errorMsg, {
                    position: 'top-right',
                    autoClose: 5000,
                    theme: 'dark',
                })
            }
        } catch (err) {
            console.error('[VerifyEmail] Error:', err)
            const netErrMsg =
                'Network error while verifying email. Please check your connection.'
            setStatus('error')
            setMessage(netErrMsg)
            toast.error(netErrMsg, {
                position: 'top-right',
                autoClose: 5000,
                theme: 'dark',
            })
        }
    }

    useEffect(() => {
        if (!router.isReady || verificationAttempted.current) return

        if (mode === 'path') {
            const pathToken =
                router.query.token ||
                (typeof window !== 'undefined'
                    ? window.location.pathname.split('/').pop()
                    : '')
            if (pathToken && pathToken !== '[token]') {
                verificationAttempted.current = true
                verifyToken(pathToken)
                return
            }
        }

        const rawQuery = router.query.token
        const queryToken = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery
        const fallbackToken =
            queryToken ||
            (typeof window !== 'undefined'
                ? new URLSearchParams(window.location.search).get('token')
                : '')

        if (fallbackToken) {
            verificationAttempted.current = true
            verifyToken(fallbackToken)
        } else {
            setStatus('missing_token')
            setMessage(
                'Verification token is missing. Please check your email link or request a new verification email below.'
            )
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query, mode])

    const handleResend = async (e) => {
        e.preventDefault()
        const trimmed = resendEmail.trim().toLowerCase()
        if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
            setResendFeedback({
                variant: 'warning',
                text: 'Please enter a valid registered email address.',
            })
            return
        }

        setResendLoading(true)
        setResendFeedback(null)

        try {
            const response = await fetch(`${host}/auth/resend-verification`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email_id: trimmed }),
            })
            const data = await response.json().catch(() => ({}))
            setResendLoading(false)

            if (response.ok || data.success) {
                const msg =
                    data.message ||
                    'Verification email sent! Please check your inbox and spam folder.'
                setResendFeedback({ variant: 'success', text: msg })
                toast.success(msg, { position: 'top-right', theme: 'dark' })
            } else {
                const errMsg =
                    data.message || 'Unable to resend verification email right now.'
                setResendFeedback({ variant: 'error', text: errMsg })
                toast.error(errMsg, { position: 'top-right', theme: 'dark' })
            }
        } catch (err) {
            console.error('[VerifyEmail Resend] Error:', err)
            setResendLoading(false)
            setResendFeedback({
                variant: 'error',
                text: 'Network error while resending verification email.',
            })
        }
    }

    const subtitle =
        status === 'success'
            ? 'Your account is now verified and ready.'
            : 'Confirming your email address to activate your account.'

    const progress =
        status === 'success' || resendFeedback?.variant === 'success'
            ? 1
            : status === 'verifying' || resendLoading || EMAIL_REGEX.test(resendEmail.trim().toLowerCase())
            ? 0.65
            : resendEmail.trim().length > 0
            ? 0.45
            : 0.2

    return (
        <>
            <Head>
                <title>Email Verification - Anwesha</title>
                <meta name="description" content="Verify your email address for Anwesha" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>

            <AuthLayout title="Email Verification" subtitle={subtitle} progress={progress}>
                {(status === 'checking' || status === 'verifying') && (
                    <AuthStatusSpinner
                        label={
                            status === 'checking'
                                ? 'Initializing verification…'
                                : 'Verifying your email address…'
                        }
                    />
                )}

                {status === 'success' && (
                    <>
                        <AuthAlert variant="success" title="Verified!">
                            {message} Redirecting to login in a few seconds…
                        </AuthAlert>
                        <AuthButton href="/userLogin" type="button">
                            Login Now
                        </AuthButton>
                    </>
                )}

                {(status === 'error' || status === 'missing_token') && (
                    <>
                        <AuthAlert
                            variant={status === 'missing_token' ? 'warning' : 'error'}
                            title={
                                status === 'missing_token'
                                    ? 'Verification Token Missing:'
                                    : 'Verification Failed:'
                            }
                        >
                            {message}
                        </AuthAlert>

                        <hr className={authShellStyles.divider} />

                        {resendFeedback && (
                            <AuthAlert variant={resendFeedback.variant}>
                                {resendFeedback.text}
                            </AuthAlert>
                        )}

                        <form className={authShellStyles.form} onSubmit={handleResend} noValidate>
                            <AuthField
                                id="resend-verification-email"
                                name="email_id"
                                type="email"
                                label="Resend Verification Email"
                                icon={Mail}
                                placeholder="Enter your registered email"
                                autoComplete="email"
                                value={resendEmail}
                                onChange={(e) => {
                                    setResendEmail(e.target.value)
                                    if (resendFeedback?.variant === 'warning') {
                                        setResendFeedback(null)
                                    }
                                }}
                                disabled={resendLoading}
                                required
                            />
                            <AuthButton
                                variant="secondary"
                                loading={resendLoading}
                                loadingLabel="Sending email…"
                            >
                                Resend Verification Link
                            </AuthButton>
                        </form>
                    </>
                )}

                <div className={authShellStyles.footerLinks}>
                    <AuthBackToLogin href="/userLogin" />
                </div>
            </AuthLayout>
        </>
    )
}
