import { useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { Check, Lock, X } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import { api, safeInternalPath } from '../lib/api'
import {
    AuthAlert,
    AuthButton,
    AuthLayout,
    AuthPasswordField,
    AuthStatusSpinner,
    authShellStyles as shell,
} from '../components/UserRegister-Login/AuthShell'
import styles from '../styles/account-forms.module.css'

const byteLength = (value) => new TextEncoder().encode(value).length

const RULES = [
    {
        id: 'length',
        label: 'At least 8 characters',
        test: (value) => value.length >= 8,
    },
    {
        id: 'letter',
        label: 'At least one letter',
        test: (value) => /[A-Za-z]/.test(value),
    },
    {
        id: 'number',
        label: 'At least one number',
        test: (value) => /\d/.test(value),
    },
    {
        id: 'bytes',
        label: 'Not longer than 72 bytes',
        test: (value) => byteLength(value) <= 72,
    },
]

function RuleList({ value }) {
    return (
        <ul className={styles.rules} aria-label="Password requirements">
            {RULES.map((rule) => {
                const met = value.length > 0 && rule.test(value)
                return (
                    <li key={rule.id} data-met={met || undefined}>
                        {met ? (
                            <Check size={15} aria-hidden="true" />
                        ) : (
                            <X size={15} aria-hidden="true" />
                        )}
                        <span>{rule.label}</span>
                        <span className="sr-only">
                            {met ? '(done)' : '(not yet)'}
                        </span>
                    </li>
                )
            })}
        </ul>
    )
}

export default function SetPasswordPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const callback = safeInternalPath(router.query.callbackUrl, '/profile')

    const [password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [done, setDone] = useState(false)

    const canAddPassword = auth.state?.user?.has_password === false
    const allowedToSetPassword = auth.mustChangePassword || canAddPassword

    useEffect(() => {
        if (!router.isReady || done) return
        if (auth.isAuth && auth.state?.user && !allowedToSetPassword)
            router.replace(callback)
    }, [
        router,
        router.isReady,
        auth.isAuth,
        auth.state?.user,
        allowedToSetPassword,
        callback,
        done,
    ])

    const validate = () => {
        const next = {}
        const failed = RULES.filter((rule) => !rule.test(password))
        if (!password) next.password = 'Enter a new password.'
        else if (failed.length) next.password = `${failed[0].label}.`
        if (!confirm) next.confirm = 'Confirm your new password.'
        else if (confirm !== password) next.confirm = 'Passwords do not match.'
        setErrors(next)
        return Object.keys(next).length === 0
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (submitting) return
        setFormError('')
        if (!validate()) return

        setSubmitting(true)
        const result = await api.post('/auth/set-password', {
            new_password: password,
            confirm_password: confirm,
        })
        setSubmitting(false)

        if (result.status === 401) {
            auth.logout('Your session has expired. Please log in again.')
            router.replace(
                `/userLogin?callbackUrl=${encodeURIComponent(callback)}`
            )
            return
        }
        if (!result.ok || !result.data.token) {
            setFormError(
                result.message ||
                    'Could not update your password. Please try again.'
            )
            return
        }

        setDone(true)
        auth.setSession(result.data.token, result.data.user)
        toast.success('Password updated. Welcome to Anwesha!')
        router.replace(callback)
    }

    const handleLogout = () => {
        auth.logout()
        router.push('/userLogin')
    }

    const addingPassword = canAddPassword && !auth.mustChangePassword
    const rulesMet = password
        ? RULES.filter((rule) => rule.test(password)).length
        : 0
    const progress =
        (rulesMet / RULES.length) * 0.7 +
        (password && confirm === password ? 0.3 : 0)
    const ready =
        router.isReady && auth.isAuth && (allowedToSetPassword || done)

    return (
        <>
            <Head>
                <title>Set a new password | Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <AuthLayout
                title={addingPassword ? 'Add a password' : 'Set a new password'}
                subtitle={
                    addingPassword
                        ? 'You signed in with Google. With a password you can also log in using your email.'
                        : 'You signed in with the temporary password we emailed you. Choose your own to continue.'
                }
                cardTitle="Choose a password"
                cardSubtitle={
                    auth.mustChangePassword
                        ? 'It must be different from the one we emailed you.'
                        : 'Use one you do not use anywhere else.'
                }
                progress={progress}
            >
                {!ready ? (
                    <AuthStatusSpinner label="Checking your session…" />
                ) : (
                    <>
                        {formError && (
                            <AuthAlert variant="error">{formError}</AuthAlert>
                        )}
                        <form
                            onSubmit={handleSubmit}
                            noValidate
                            className={shell.form}
                        >
                            <AuthPasswordField
                                id="new-password"
                                label="New password"
                                icon={Lock}
                                autoComplete="new-password"
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                error={errors.password}
                                placeholder="Create a strong password"
                                disabled={submitting}
                                required
                            />
                            <RuleList value={password} />
                            <AuthPasswordField
                                id="confirm-password"
                                label="Confirm new password"
                                icon={Lock}
                                autoComplete="new-password"
                                value={confirm}
                                onChange={(event) =>
                                    setConfirm(event.target.value)
                                }
                                error={errors.confirm}
                                placeholder="Type it again"
                                disabled={submitting}
                                required
                            />
                            <AuthButton
                                loading={submitting}
                                loadingLabel="Saving"
                            >
                                Save and continue
                            </AuthButton>
                        </form>
                        <div className={shell.footerLinks}>
                            <span>
                                Not your account?{' '}
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className={shell.linkButton}
                                >
                                    Log out
                                </button>
                            </span>
                        </div>
                    </>
                )}
            </AuthLayout>
        </>
    )
}
