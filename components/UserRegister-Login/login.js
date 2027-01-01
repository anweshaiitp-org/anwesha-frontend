import React, { useContext, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { motion, useReducedMotion } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import styles from './login.module.css'
import { ButtonLoader } from '../Loader'
import { AuthContext } from '../authContext'
import { safeInternalPath } from '../../lib/api'
import { GOOGLE_CLIENT_ID, authenticateWithGoogleIdToken } from '../../lib/googleAuth'
import { createPhoenixScene } from '../home27/phoenixScene'
import GoogleSignInButton from './GoogleSignInButton'

const GoogleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
        />
        <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
        />
        <path
            fill="#FBBC05"
            d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09Z"
        />
        <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
        />
    </svg>
)

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const isStrongPassword = (value) => {
    if (typeof value !== 'string') return false
    const bytes = new TextEncoder().encode(value).length
    return value.length >= 8 && bytes <= 72 && /[A-Za-z]/.test(value) && /\d/.test(value)
}

const UserLoginForm = () => {
    const router = useRouter()
    const context = useContext(AuthContext)
    const reduceMotion = useReducedMotion()
    const [email, setEmail] = React.useState('')
    const [password, setPassword] = React.useState('')
    const [showPassword, setShowPassword] = React.useState(false)
    const [loaded, setloaded] = React.useState(false)
    const [googleAccountPrompt, setGoogleAccountPrompt] = React.useState(false)
    const [linkingPassword, setLinkingPassword] = React.useState(false)

    const canvasRef = useRef(null)
    const glowRef = useRef(null)
    const sceneRef = useRef(null)
    const prevStepsRef = useRef(0)

    const completedSteps = (email.includes('@') ? 1 : 0) + (password.length > 0 ? 1 : 0)
    const progress = completedSteps / 2

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return undefined
        let scene = null
        try {
            scene = createPhoenixScene(canvas, glowRef.current, { centerInCanvas: true })
        } catch (err) {
            console.error('[Login] Phoenix WebGL2 init error:', err)
        }
        sceneRef.current = scene
        if (scene) scene.setProgress(progress)
        return () => {
            scene?.destroy()
            sceneRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        const scene = sceneRef.current
        if (scene) {
            scene.setProgress(progress)
            if (completedSteps > prevStepsRef.current) scene.pulse()
        }
        prevStepsRef.current = completedSteps
    }, [progress, completedSteps])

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
                router.replace(`/set-password?callbackUrl=${encodeURIComponent(callbackUrl)}`)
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
                router.replace(getDestination(googleRes.data.user))
                return
            }

            context.setSession(setData.token, setData.user)
            toast.success('Google verified and password login added! You can now sign in both ways.', {
                position: 'top-right',
                autoClose: 4000,
                theme: 'light',
            })
            router.replace(getDestination(setData.user))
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
                    router.replace(destination)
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
        <>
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
            <section
                className={styles.page}
                style={{ '--p': progress.toFixed(3) }}
                aria-label="User login"
                onPointerMove={(e) => sceneRef.current?.setPointer(e.clientX, e.clientY)}
                onPointerLeave={() => sceneRef.current?.clearPointer()}
            >

            {/* Left dark editorial panel with live WebGL2 origami phoenix */}
            <div className={styles.artPanel}>
                <div className={styles.scene} aria-hidden="true">
                    <div ref={glowRef} className={styles.glow} />
                    <canvas ref={canvasRef} className={styles.birds} />
                </div>

                <motion.div
                    className={styles.brandCopy}
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                    <h1 className={styles.headline}>Welcome back</h1>
                    <p className={styles.subtitle}>
                        Sign in to access your fest pass, events, workshops, and profile.
                    </p>
                </motion.div>
            </div>

            {/* Right warm cream form panel */}
            <div className={styles.formPanel}>
                <motion.div
                    className={styles.formInner}
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                    <header className={styles.formHeader}>
                        <h2 className={styles.formTitle}>Sign in</h2>
                        <p className={styles.formLead}>
                            Use your registered email or continue with Google.
                        </p>
                    </header>

                    <form className={styles.form} onSubmit={handleSubmit} noValidate>
                        <div className={styles.field}>
                            <label htmlFor="email_id" className={styles.label}>
                                Email ID
                            </label>
                            <input
                                type="email"
                                id="email_id"
                                name="Email_Id"
                                className={styles.input}
                                placeholder="Eg: name@gmail.com"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value)
                                    setGoogleAccountPrompt(false)
                                }}
                                required
                            />
                        </div>

                        <div className={styles.field}>
                            <div className={styles.labelRow}>
                                <label htmlFor="pwd" className={styles.label}>
                                    Password
                                </label>
                                <Link href="/password-reset" className={styles.forgotLink}>
                                    Forgot password?
                                </Link>
                            </div>
                            <div className={styles.inputWrap}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="pwd"
                                    name="Password"
                                    className={`${styles.input} ${styles.inputWithToggle}`}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    className={styles.togglePwd}
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
                                    ) : (
                                        <Eye size={18} strokeWidth={2} aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {googleAccountPrompt && (
                            <div className={styles.googlePrompt} role="status">
                                <p className={styles.googlePromptTitle}>
                                    Google account without a password
                                </p>
                                <p className={styles.googlePromptText}>
                                    This email is registered with Google Sign-In. Continue with Google below, or verify ownership with Google to add your entered password as an additional login method.
                                </p>
                                <GoogleSignInButton
                                    text="continue_with"
                                    disabled={linkingPassword}
                                    onCredential={handleVerifyGoogleAndAddPassword}
                                    faceClassName={styles.googleBtn}
                                >
                                    <GoogleIcon />
                                    <span aria-hidden="true">Verify with Google</span>
                                </GoogleSignInButton>
                                <p className={styles.googlePromptHint}>
                                    Clicking above verifies {email.trim() || 'your email'} via Google before setting the password.
                                </p>
                            </div>
                        )}

                        <button
                            type="submit"
                            className={styles.submitBtn}
                            disabled={loaded || linkingPassword}
                        >
                            <ButtonLoader loading={loaded} label="LOGGING IN">
                                LOGIN
                            </ButtonLoader>
                        </button>
                    </form>

                    <div className={styles.divider}>
                        <span>OR</span>
                    </div>

                    <div className={styles.googleWrap}>
                        {GOOGLE_CLIENT_ID ? (
                            <GoogleSignInButton
                                text="continue_with"
                                disabled={loaded || linkingPassword}
                                faceClassName={styles.googleBtn}
                            >
                                <GoogleIcon />
                                <span aria-hidden="true">Continue with Google</span>
                            </GoogleSignInButton>
                        ) : (
                            <button
                                type="button"
                                className={styles.googleBtn}
                                disabled={loaded || linkingPassword}
                                onClick={() => {
                                    toast.info('Google Sign-In requires NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local', {
                                        position: 'top-right',
                                        autoClose: 4000,
                                        theme: 'light',
                                    })
                                }}
                            >
                                <GoogleIcon />
                                <span>Continue with Google</span>
                            </button>
                        )}
                    </div>

                    <p className={styles.registerPrompt}>
                        Don&apos;t have an account?{' '}
                        <Link href="/userRegister" className={styles.registerLink}>
                            Register here.
                        </Link>
                    </p>
                </motion.div>
            </div>
        </section>
        </>
    )
}

export default UserLoginForm
