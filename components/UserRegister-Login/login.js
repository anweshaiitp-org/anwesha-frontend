import React, { useContext, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import styles from './style.module.css'
import { ButtonLoader } from '../Loader'
import { motion } from 'framer-motion'
import { ToastContainer, toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import 'react-toastify/dist/ReactToastify.css'
import { safeInternalPath } from '../../lib/api'
import { authenticateWithGoogleIdToken } from '../../lib/googleAuth'
import GoogleSignInButton from './GoogleSignInButton'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const cn = (...classes) => {
    return classes.filter(Boolean).join(' ')
}

const isStrongPassword = (value) => {
    if (typeof value !== 'string') return false
    const bytes = new TextEncoder().encode(value).length
    return value.length >= 8 && bytes <= 72 && /[A-Za-z]/.test(value) && /\d/.test(value)
}

const UserLoginForm = () => {
    const router = useRouter()
    const context = useContext(AuthContext)
    const [email, setEmail] = React.useState('')
    const [password, setPassword] = React.useState('')
    const [loaded, setloaded] = React.useState(false)
    const [googleAccountPrompt, setGoogleAccountPrompt] = React.useState(false)
    const [linkingPassword, setLinkingPassword] = React.useState(false)

    useEffect(() => {
        const checkIOS = () => {
            const iOSDevice =
                /iPad|iPhone|iPod/.test(navigator.userAgent) ||
                (navigator.userAgent.includes('Mac') &&
                    'ontouchend' in document)

            if (iOSDevice) {
                toast(
                    'Disable prevent cross site tracking in safari->settings',
                    {
                        position: 'top-right',
                        autoClose: 7000,
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        progress: undefined,
                        theme: 'light',
                    }
                )
            }
        }

        checkIOS()
    }, [])

    const getDestination = (userData) => {
        const callbackUrl = safeInternalPath(
            router.query.callbackUrl ||
            router.query.redirect ||
            router.query.returnUrl,
            '/profile'
        )
        if (userData?.onboarding_required) {
            return `/complete-profile?callbackUrl=${encodeURIComponent(callbackUrl)}`
        }
        if (userData?.must_change_password) {
            return `/set-password?callbackUrl=${encodeURIComponent(callbackUrl)}`
        }
        return callbackUrl
    }

    const handleVerifyGoogleAndAddPassword = async (credential) => {
        setLinkingPassword(true)
        try {
            const googleRes = await authenticateWithGoogleIdToken(credential)
            if (!googleRes.ok || !googleRes.data?.token) {
                toast.error(googleRes.message || 'Google verification failed.', {
                    position: 'top-right',
                    autoClose: 4000,
                    theme: 'light',
                })
                return
            }

            const googleEmail = String(googleRes.data.user?.email_id || '').trim().toLowerCase()
            const typedEmail = email.trim().toLowerCase()
            if (typedEmail && googleEmail !== typedEmail) {
                toast.error(
                    `Please sign in with ${typedEmail} (you signed in with ${googleEmail}). No password was changed.`,
                    {
                        position: 'top-right',
                        autoClose: 5500,
                        theme: 'light',
                    }
                )
                return
            }

            context.setSession(googleRes.data.token, googleRes.data.user)

            if (!isStrongPassword(password)) {
                toast.info(
                    'Verified with Google! Choose a password (8+ chars, with a letter and a number) to enable email & password login.',
                    {
                        position: 'top-right',
                        autoClose: 4500,
                        theme: 'light',
                    }
                )
                const callbackUrl = safeInternalPath(
                    router.query.callbackUrl ||
                    router.query.redirect ||
                    router.query.returnUrl,
                    '/profile'
                )
                router.push(`/set-password?callbackUrl=${encodeURIComponent(callbackUrl)}`)
                return
            }

            const setRes = await fetch(`${host}/auth/set-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${googleRes.data.token}`,
                },
                body: JSON.stringify({
                    new_password: password,
                    confirm_password: password,
                }),
            })
            const setData = await setRes.json().catch(() => ({}))

            if (!setRes.ok || !setData.success || !setData.token) {
                toast.error(setData.message || 'Verified with Google, but could not add password.', {
                    position: 'top-right',
                    autoClose: 4500,
                    theme: 'light',
                })
                router.push(getDestination(googleRes.data.user))
                return
            }

            context.setSession(setData.token, setData.user)
            toast.success('Google verified and password login added! You can now sign in both ways.', {
                position: 'top-right',
                autoClose: 4000,
                theme: 'light',
            })
            router.push(getDestination(setData.user))
        } catch (err) {
            console.error('[Login] Verify Google & add password error:', err)
            toast.error('Could not verify Google account. Check your connection.', {
                position: 'top-right',
                autoClose: 3500,
                theme: 'light',
            })
        } finally {
            setLinkingPassword(false)
        }
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setGoogleAccountPrompt(false)

        if (email.length === 0 || password.length === 0) {
            toast.warning('Please fill email and password', {
                position: 'top-right',
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: 'light',
            })
            return
        }

        setloaded(true)

        try {
            const response = await fetch(`${host}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email_id: email,
                    password: password,
                }),
            })

            const data = await response.json().catch(() => ({}))

            setloaded(false)

            if (response.ok && data.success === true) {
                const token = data.token || data.access_token

                if (!token) {
                    toast.error('Login response missing token', {
                        position: 'top-right',
                        autoClose: 3000,
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        progress: undefined,
                        theme: 'light',
                    })
                    return
                }

                context.persistToken(token)

                toast.success('You are successfully logged in', {
                    position: 'top-right',
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: 'light',
                })

                const destination = getDestination(data.user)

                setTimeout(() => {
                    context.getUser(token)
                    router.push(destination)
                }, 150)

                return
            }

            if (response.status === 403 && data.code === 'GOOGLE_ACCOUNT_NO_PASSWORD') {
                setGoogleAccountPrompt(true)
                toast.info(
                    data.message ||
                    'This account uses Google Sign-In. Sign in with Google or verify with Google to add this password.',
                    {
                        position: 'top-right',
                        autoClose: 6000,
                        theme: 'light',
                    }
                )
                return
            }

            if (response.status === 403) {
                toast.error(
                    `${data.message || 'Email verification required'} (check in Spam folder)`,
                    {
                        position: 'top-right',
                        autoClose: 6000,
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        progress: undefined,
                        theme: 'light',
                    }
                )
                return
            }

            toast.error(
                data.message ||
                data.error ||
                'Unable to login. Please check your credentials.',
                {
                    position: 'top-right',
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: 'light',
                }
            )
        } catch (err) {
            console.error('[Login] Error:', err)
            setloaded(false)

            toast.error(
                'Login failed. Check your internet connection',
                {
                    position: 'top-right',
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: 'light',
                }
            )
        }
    }

    return (
        <div className={styles.container_login}>
            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
            />

            <motion.form
                initial={{ opacity: 0, x: '-20%' }}
                whileInView={{ opacity: 1, x: '0%' }}
                transition={{ duration: 1 }}
            >
                <div className={styles.container}>
                    <div className={styles.form_login}>
                        <h1
                            className={styles.register_page_heading}
                        >
                            Welcome Back!
                        </h1>

                        <div className={styles.field}>
                            <label htmlFor="email_id">Email ID</label>
                            <br />
                            <input
                                type="email"
                                name="Email_Id"
                                placeholder="Enter your email address"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value)
                                    setGoogleAccountPrompt(false)
                                }}
                                required
                            />
                            <br />
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="password">Password</label>
                            <br />
                            <input
                                type="password"
                                id="pwd"
                                name="Password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                                required
                            />
                            <br />

                            <br />

                            <div className={styles.passwd_box}>
                                <Link
                                    href="/password-reset"
                                    style={{
                                        color: '#ffffff',
                                        marginTop: -8,
                                        textAlign: 'right',
                                    }}
                                >
                                    Forgot password?
                                </Link>
                            </div>
                        </div>

                        {googleAccountPrompt && (
                            <div
                                style={{
                                    marginTop: 14,
                                    marginBottom: 8,
                                    padding: '12px 14px',
                                    borderRadius: 12,
                                    border: '1px solid rgba(231, 193, 101, 0.45)',
                                    background: 'rgba(231, 193, 101, 0.1)',
                                    color: '#f3ecf7',
                                    fontSize: '0.84rem',
                                    lineHeight: 1.45,
                                }}
                            >
                                <p style={{ fontWeight: 600, color: '#e7c165', marginBottom: 6 }}>
                                    Google account without a password
                                </p>
                                <p style={{ marginBottom: 10 }}>
                                    This email is registered with Google Sign-In. Continue with Google below, or verify ownership with Google to add your entered password as an additional login method.
                                </p>
                                <GoogleSignInButton
                                    text="continue_with"
                                    disabled={linkingPassword}
                                    onCredential={handleVerifyGoogleAndAddPassword}
                                />
                                <p style={{ fontSize: '0.75rem', color: '#c3b5cd', marginTop: 6, textAlign: 'center' }}>
                                    Clicking above verifies {email.trim() || 'your email'} via Google before setting the password.
                                </p>
                            </div>
                        )}

                        <br />

                        <div className={styles.hero_button}>
                            <button
                                onClick={handleSubmit}
                                className={cn(
                                    styles.register_button
                                )}
                                disabled={loaded || linkingPassword}
                            >
                                <ButtonLoader loading={loaded} label="LOGGING IN">LOGIN</ButtonLoader>
                            </button>
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                margin: '16px 0 12px',
                                color: 'rgba(255,255,255,0.65)',
                                fontSize: '0.78rem',
                            }}
                        >
                            <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.2)' }} />
                            <span>OR</span>
                            <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.2)' }} />
                        </div>

                        <GoogleSignInButton text="continue_with" disabled={loaded || linkingPassword} />

                        <p
                            style={{
                                fontSize: '0.8rem',
                                marginTop: 18,
                                textAlign: 'center',
                            }}
                        >
                            Don&apos;t have an account? &nbsp;
                            <Link
                                href="/userRegister"
                                style={{
                                    color: '#ffffff',
                                    fontWeight: 600,
                                }}
                            >
                                Register here.
                            </Link>
                        </p>
                    </div>
                </div>
            </motion.form>
        </div>
    )
}

export default UserLoginForm
