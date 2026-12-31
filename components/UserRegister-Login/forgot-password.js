import React, { useState } from 'react'
import { Mail } from 'lucide-react'
import { toast } from 'react-toastify'
import {
    AuthAlert,
    AuthBackToLogin,
    AuthButton,
    AuthField,
    AuthLayout,
    authShellStyles,
} from './AuthShell'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
const EMAIL_REGEX =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/

const ForgotPassword = () => {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [feedback, setFeedback] = useState(null) // { variant: 'success' | 'error' | 'warning', text: string }

    const handleSubmit = async (event) => {
        event.preventDefault()

        const trimmedEmail = email.trim().toLowerCase()
        if (!trimmedEmail) {
            const msg = 'Please enter your registered email address.'
            setFeedback({ variant: 'warning', text: msg })
            toast.warning(msg, { position: 'top-right', theme: 'dark' })
            return
        }

        if (!EMAIL_REGEX.test(trimmedEmail)) {
            const msg = 'Please provide a valid email address.'
            setFeedback({ variant: 'warning', text: msg })
            toast.warning(msg, { position: 'top-right', theme: 'dark' })
            return
        }

        setLoading(true)
        setFeedback(null)

        try {
            const response = await fetch(`${host}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email_id: trimmedEmail }),
            })

            const data = await response.json().catch(() => ({}))
            setLoading(false)

            if (response.status === 200 || response.status === 201 || data.success) {
                const successMsg =
                    data.message ||
                    'Please check your email for the password reset link. Make sure to check your spam folder.'
                setFeedback({ variant: 'success', text: successMsg })
                toast.success(successMsg, {
                    position: 'top-right',
                    autoClose: 5000,
                    theme: 'dark',
                })
            } else {
                const errMsg =
                    data.message || 'Unable to request password reset. Please try again.'
                setFeedback({ variant: 'error', text: errMsg })
                toast.error(errMsg, {
                    position: 'top-right',
                    autoClose: 4000,
                    theme: 'dark',
                })
            }
        } catch (err) {
            console.error('[ForgotPassword] Error:', err)
            setLoading(false)
            const netErr = 'Password reset failed. Check your internet connection.'
            setFeedback({ variant: 'error', text: netErr })
            toast.error(netErr, { position: 'top-right', theme: 'dark' })
        }
    }

    const progress =
        loading || feedback?.variant === 'success'
            ? 1
            : EMAIL_REGEX.test(email.trim().toLowerCase())
            ? 0.8
            : email.trim().length > 0
            ? 0.45
            : 0

    return (
        <AuthLayout
            title="Forgot Password"
            subtitle="Enter your registered email address and we will send you a link to reset your password."
            progress={progress}
        >
            {feedback && (
                <AuthAlert variant={feedback.variant}>{feedback.text}</AuthAlert>
            )}

            <form className={authShellStyles.form} onSubmit={handleSubmit} noValidate>
                <AuthField
                    id="forgot-email"
                    name="Email_Id"
                    type="email"
                    label="Registered Email"
                    icon={Mail}
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value)
                        if (feedback?.variant === 'warning') setFeedback(null)
                    }}
                    disabled={loading}
                    required
                />

                <AuthButton loading={loading} loadingLabel="Sending reset link…">
                    Send Reset Link
                </AuthButton>
            </form>

            <div className={authShellStyles.footerLinks}>
                <AuthBackToLogin href="/userLogin" />
            </div>
        </AuthLayout>
    )
}

export default ForgotPassword
