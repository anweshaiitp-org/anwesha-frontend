import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import { toast } from 'react-toastify'
import {
    AuthAlert,
    AuthBackToLogin,
    AuthButton,
    AuthLayout,
    AuthPasswordField,
    authShellStyles,
} from '../../components/UserRegister-Login/AuthShell'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const ResetPassword = () => {
    const router = useRouter()
    const { token } = router.query
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [feedback, setFeedback] = useState(null) // { variant: 'success' | 'error' | 'warning', text: string }
    const [tokenError, setTokenError] = useState(false)
    const redirectTimerRef = useRef(null)

    useEffect(() => {
        return () => {
            if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
        }
    }, [])

    const resolveToken = () => {
        const queryToken = Array.isArray(token) ? token[0] : token
        if (queryToken && queryToken !== '[token]') return queryToken
        if (typeof window !== 'undefined') {
            const segment = window.location.pathname.split('/').pop()
            if (segment && segment !== '[token]' && segment !== 'reset-password') return segment
        }
        return ''
    }

    const lengthValid = password.length >= 6
    const hasMismatch = confirmPassword.length > 0 && password !== confirmPassword
    const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword

    const handleSubmit = async (event) => {
        event.preventDefault()
        setTokenError(false)

        const resetToken = resolveToken()
        if (!resetToken) {
            const msg = 'Reset token is missing from the URL.'
            setTokenError(true)
            setFeedback({ variant: 'error', text: msg })
            toast.error(msg, { position: 'top-right', theme: 'dark' })
            return
        }

        if (!password || !confirmPassword) {
            const msg = 'Please fill in all password fields.'
            setFeedback({ variant: 'warning', text: msg })
            toast.warning(msg, { position: 'top-right', autoClose: 3000, theme: 'dark' })
            return
        }

        if (password !== confirmPassword) {
            const msg = 'Passwords do not match.'
            setFeedback({ variant: 'error', text: msg })
            toast.error(msg, { position: 'top-right', autoClose: 3000, theme: 'dark' })
            return
        }

        if (password.length < 6) {
            const msg = 'Password must be at least 6 characters long.'
            setFeedback({ variant: 'warning', text: msg })
            toast.warning(msg, { position: 'top-right', autoClose: 3000, theme: 'dark' })
            return
        }

        setLoading(true)
        setFeedback(null)

        try {
            const response = await fetch(`${host}/auth/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    token: resetToken,
                    password: password,
                    new_password: password,
                }),
            })

            const data = await response.json().catch(() => ({}))
            setLoading(false)

            if (response.status === 200 || data.success) {
                const successMsg =
                    data.message || 'Password reset successfully! Redirecting to login…'
                setFeedback({ variant: 'success', text: successMsg })
                toast.success(successMsg, {
                    position: 'top-right',
                    autoClose: 3000,
                    theme: 'dark',
                })
                redirectTimerRef.current = setTimeout(() => {
                    router.push('/userLogin')
                }, 2000)
            } else {
                const errMsg =
                    data.message || 'Unable to reset password. The link may have expired.'
                setTokenError(true)
                setFeedback({ variant: 'error', text: errMsg })
                toast.error(errMsg, {
                    position: 'top-right',
                    autoClose: 4000,
                    theme: 'dark',
                })
            }
        } catch (err) {
            console.error('[ResetPassword] Error:', err)
            setLoading(false)
            const netErr = 'Password reset failed. Check your internet connection.'
            setFeedback({ variant: 'error', text: netErr })
            toast.error(netErr, { position: 'top-right', theme: 'dark' })
        }
    }

    const progress =
        loading || feedback?.variant === 'success'
            ? 1
            : lengthValid && passwordsMatch
            ? 0.85
            : lengthValid
            ? 0.55
            : password.length > 0
            ? 0.3
            : 0

    return (
        <>
            <Head>
                <title>Set New Password - Anwesha</title>
                <meta name="description" content="Set a new password for your Anwesha account" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>

            <AuthLayout
                title="Set New Password"
                subtitle="Choose a strong new password for your account."
                progress={progress}
            >
                {feedback && (
                    <AuthAlert variant={feedback.variant}>{feedback.text}</AuthAlert>
                )}

                <form className={authShellStyles.form} onSubmit={handleSubmit} noValidate>
                    <AuthPasswordField
                        id="new-password"
                        name="password"
                        label="New Password"
                        icon={Lock}
                        placeholder="Enter new password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value)
                            if (feedback?.variant === 'warning') setFeedback(null)
                        }}
                        disabled={loading || feedback?.variant === 'success'}
                        hint={
                            password.length === 0
                                ? 'Minimum 6 characters required'
                                : lengthValid
                                ? 'Password length looks good'
                                : 'Must be at least 6 characters'
                        }
                        hintTone={
                            password.length === 0
                                ? 'default'
                                : lengthValid
                                ? 'ok'
                                : 'error'
                        }
                        required
                    />

                    <AuthPasswordField
                        id="confirm-password"
                        name="confirmPassword"
                        label="Confirm Password"
                        icon={Lock}
                        placeholder="Confirm new password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            if (feedback?.variant === 'warning') setFeedback(null)
                        }}
                        disabled={loading || feedback?.variant === 'success'}
                        error={hasMismatch ? 'Passwords do not match' : undefined}
                        hint={passwordsMatch ? 'Passwords match' : undefined}
                        hintTone={passwordsMatch ? 'ok' : 'default'}
                        required
                    />

                    <AuthButton
                        loading={loading}
                        loadingLabel="Resetting password…"
                        disabled={feedback?.variant === 'success'}
                    >
                        Reset Password
                    </AuthButton>
                </form>

                <div className={authShellStyles.footerLinks}>
                    <AuthBackToLogin href="/userLogin" />
                    {tokenError && (
                        <Link href="/forgot-password" className={authShellStyles.backLink}>
                            Request a new reset link
                        </Link>
                    )}
                </div>
            </AuthLayout>
        </>
    )
}

export default ResetPassword
