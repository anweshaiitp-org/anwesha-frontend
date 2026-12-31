import React, { useContext, useState } from 'react'
import { useRouter } from 'next/router'
import { KeyRound, Lock } from 'lucide-react'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import {
    AuthBackToLogin,
    AuthButton,
    AuthLayout,
    AuthPasswordField,
    authShellStyles,
} from './AuthShell'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const ChangePasswordForm = () => {
    const router = useRouter()
    const context = useContext(AuthContext)
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (!currentPassword || !newPassword || !confirmPassword) {
            toast.warning('Please fill in all password fields', {
                position: 'top-right',
                autoClose: 3000,
                theme: 'light',
            })
            return
        }

        if (newPassword.length < 8) {
            toast.error('New password must be at least 8 characters long', {
                position: 'top-right',
                autoClose: 3000,
                theme: 'light',
            })
            return
        }

        if (newPassword !== confirmPassword) {
            toast.error('New password and confirm password do not match', {
                position: 'top-right',
                autoClose: 3000,
                theme: 'light',
            })
            return
        }

        if (currentPassword === newPassword) {
            toast.error(
                'New password must be different from current password',
                {
                    position: 'top-right',
                    autoClose: 3000,
                    theme: 'light',
                }
            )
            return
        }

        setLoading(true)

        try {
            const authHeaders = context?.getAuthHeaders
                ? context.getAuthHeaders()
                : {}
            const response = await fetch(`${host}/users/change-password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword,
                }),
            })

            const data = await response.json().catch(() => ({}))
            setLoading(false)

            if (response.ok && data.success !== false) {
                toast.success(
                    data.message ||
                        'Password changed successfully! Redirecting to profile...',
                    {
                        position: 'top-right',
                        autoClose: 3000,
                        theme: 'light',
                    }
                )
                setTimeout(() => {
                    router.push('/profile')
                }, 1500)
                return
            }

            toast.error(
                data.message ||
                    data.error ||
                    'Unable to change password. Please check your current password.',
                {
                    position: 'top-right',
                    autoClose: 3000,
                    theme: 'light',
                }
            )
        } catch (err) {
            console.error('[ChangePassword] Error:', err)
            setLoading(false)
            toast.error('Failed to change password. Check your connection.', {
                position: 'top-right',
                autoClose: 3000,
                theme: 'light',
            })
        }
    }

    const longEnough = newPassword.length >= 8
    const matches =
        confirmPassword.length > 0 && confirmPassword === newPassword
    const progress =
        [currentPassword.length > 0, longEnough, longEnough && matches].filter(
            Boolean
        ).length / 3

    return (
        <AuthLayout
            title="Change password"
            subtitle="Pick something new that only you know. You stay signed in on this device."
            cardTitle="New password"
            cardSubtitle="Enter your current password first, then the new one twice."
            progress={progress}
        >
            <form
                className={authShellStyles.form}
                onSubmit={handleSubmit}
                noValidate
            >
                <AuthPasswordField
                    id="current_password"
                    name="current_password"
                    label="Current password"
                    icon={KeyRound}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={loading}
                    required
                />
                <AuthPasswordField
                    id="new_password"
                    name="new_password"
                    label="New password"
                    icon={Lock}
                    placeholder="Enter your new password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    hint={longEnough ? 'Long enough' : 'At least 8 characters'}
                    hintTone={longEnough ? 'ok' : 'default'}
                    required
                />
                <AuthPasswordField
                    id="confirm_password"
                    name="confirm_password"
                    label="Confirm new password"
                    icon={Lock}
                    placeholder="Type it again"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    hint={
                        confirmPassword &&
                        (matches
                            ? 'Passwords match'
                            : 'Passwords do not match yet')
                    }
                    hintTone={matches ? 'ok' : 'error'}
                    required
                />
                <AuthButton loading={loading} loadingLabel="Changing">
                    Change password
                </AuthButton>
            </form>
            <div className={authShellStyles.footerLinks}>
                <AuthBackToLogin href="/profile" label="Back to profile" />
            </div>
        </AuthLayout>
    )
}

export default ChangePasswordForm
