import { useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { Check, Eye, EyeOff, KeyRound, X } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import { api, safeInternalPath } from '../lib/api'
import { Alert, Button, Eyebrow, Field, Input, LoadingBlock, PageShell, Panel, cx } from '../components/Fest/ui'

const byteLength = (value) => new TextEncoder().encode(value).length

const RULES = [
    { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
    { id: 'letter', label: 'At least one letter', test: (value) => /[A-Za-z]/.test(value) },
    { id: 'number', label: 'At least one number', test: (value) => /\d/.test(value) },
    { id: 'bytes', label: 'Not longer than 72 bytes', test: (value) => byteLength(value) <= 72 },
]

function PasswordInput({ id, visible, onToggle, ...props }) {
    return (
        <div className="relative">
            <Input id={id} type={visible ? 'text' : 'password'} className="pr-12" {...props} />
            <button
                type="button"
                onClick={onToggle}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                aria-controls={id}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#c3b5cd] transition hover:text-[#e7c165] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]"
            >
                {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
        </div>
    )
}

function RuleList({ value }) {
    return (
        <ul className="grid gap-1.5 sm:grid-cols-2" aria-label="Password requirements">
            {RULES.map((rule) => {
                const met = value.length > 0 && rule.test(value)
                return (
                    <li key={rule.id} className={cx('flex items-center gap-2 text-xs', met ? 'text-emerald-300' : 'text-[#9c8aa8]')}>
                        {met ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                        <span>{rule.label}</span>
                        <span className="sr-only">{met ? '(done)' : '(not yet)'}</span>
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
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [done, setDone] = useState(false)

    const canAddPassword = auth.state?.user?.has_password === false
    const allowedToSetPassword = auth.mustChangePassword || canAddPassword

    useEffect(() => {
        if (!router.isReady || done) return
        if (auth.isAuth && auth.state?.user && !allowedToSetPassword) router.replace(callback)
    }, [router, router.isReady, auth.isAuth, auth.state?.user, allowedToSetPassword, callback, done])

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
        const result = await api.post('/auth/set-password', { new_password: password, confirm_password: confirm })
        setSubmitting(false)

        if (result.status === 401) {
            auth.logout('Your session has expired. Please log in again.')
            router.replace(`/userLogin?callbackUrl=${encodeURIComponent(callback)}`)
            return
        }
        if (!result.ok || !result.data.token) {
            setFormError(result.message || 'Could not update your password. Please try again.')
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

    const ready = router.isReady && auth.isAuth && (allowedToSetPassword || done)

    return (
        <>
            <Head>
                <title>Set a new password | Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <PageShell width="max-w-lg">
                {!ready ? (
                    <LoadingBlock label="Checking your session…" />
                ) : (
                    <Panel className="sm:p-8">
                        <div className="mb-6 text-center">
                            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[rgba(212,175,78,0.12)] text-[#e7c165]">
                                <KeyRound size={22} aria-hidden="true" />
                            </span>
                            <Eyebrow>Secure your account</Eyebrow>
                            <h1 className="mt-3 text-2xl font-bold">
                                {canAddPassword && !auth.mustChangePassword ? "Add password login" : "Set a new password"}
                            </h1>
                            <p className="mt-2 text-sm text-[#c3b5cd]">
                                {canAddPassword && !auth.mustChangePassword
                                    ? "You signed in with Google. Add a password so you can also log in using email and password."
                                    : "You signed in with the temporary password we emailed you. Choose your own password to continue."}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} noValidate className="space-y-5">
                            {formError && <Alert tone="danger">{formError}</Alert>}

                            <Field id="new-password" label="New password" required error={errors.password}>
                                <PasswordInput
                                    id="new-password"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    visible={showPassword}
                                    onToggle={() => setShowPassword((value) => !value)}
                                    error={errors.password}
                                    placeholder="Create a strong password"
                                    disabled={submitting}
                                />
                            </Field>

                            <RuleList value={password} />

                            <Field id="confirm-password" label="Confirm new password" required error={errors.confirm}>
                                <PasswordInput
                                    id="confirm-password"
                                    autoComplete="new-password"
                                    value={confirm}
                                    onChange={(event) => setConfirm(event.target.value)}
                                    visible={showConfirm}
                                    onToggle={() => setShowConfirm((value) => !value)}
                                    error={errors.confirm}
                                    placeholder="Type it again"
                                    disabled={submitting}
                                />
                            </Field>

                            {auth.mustChangePassword && (
                                <p className="text-xs text-[#9c8aa8]">Your new password must be different from the one we emailed you.</p>
                            )}

                            <Button type="submit" size="lg" className="w-full" loading={submitting} loadingLabel="Saving password…">
                                Save and continue
                            </Button>
                        </form>

                        <p className="mt-6 text-center text-sm text-[#9c8aa8]">
                            Not your account?{' '}
                            <button type="button" onClick={handleLogout} className="font-semibold text-[#e7c165] underline-offset-2 hover:underline">
                                Log out
                            </button>
                        </p>
                    </Panel>
                )}
            </PageShell>
        </>
    )
}
