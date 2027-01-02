import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useRouter } from 'next/router'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import {
    ONE_TAP_EXCLUDED_PREFIXES,
    authenticateWithGoogleIdToken,
    cancelGoogleOneTap,
    disableGoogleAutoSelect,
    promptGoogleOneTapWhenIdle,
    setDefaultGoogleHandler,
} from '../lib/googleAuth'
import { guestPayerToken } from '../lib/guestBooking'
import { keepSame, keepSignedLink } from '../lib/sameData'
import { PUBLIC_PAGES } from '../lib/site'
import { isGmail, PERSONAL_EMAIL_MESSAGE } from '../lib/personalEmail'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const AuthContext = React.createContext()
const { Provider } = AuthContext

const decodeJwt = (token) => {
    if (!token || typeof token !== 'string') return null
    try {
        const parts = token.split('.')
        if (parts.length !== 3) return null
        const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
        return JSON.parse(payload)
    } catch {
        return null
    }
}

const isTokenExpired = (token) => {
    const decoded = decodeJwt(token)
    if (!decoded || !decoded.exp) return false
    return decoded.exp * 1000 <= Date.now() + 5000
}

const getTokenRemainingMs = (token) => {
    const decoded = decodeJwt(token)
    if (!decoded || !decoded.exp) return 0
    return Math.max(0, decoded.exp * 1000 - Date.now())
}

// Browsers fire a timer at once when its delay is longer than this (about 24 days)
const MAX_TIMER_MS = 2 ** 31 - 1

const MUST_CHANGE_EXEMPT = [
    '/set-password',
    '/complete-profile',
    '/ticket',
    '/payment-status',
    '/verify-email',
    '/send-verification',
    '/reset-password',
    '/password-reset',
    '/forgot-password',
    '/user/reset_password',
]

const ONBOARDING_EXEMPT = [
    '/complete-profile',
    '/set-password',
    '/ticket',
    '/payment-status',
    '/verify-email',
    '/send-verification',
    '/reset-password',
    '/password-reset',
    '/forgot-password',
    '/user/reset_password',
    '/privacy',
    '/terms',
]

// Someone who has not finished their details may still look around; only pages that need an account ask for them
const BROWSING_PAGES = new Set([...PUBLIC_PAGES, '/events/[eventId]'])

const safeCallback = (value, fallback) => {
    const path = Array.isArray(value) ? value[0] : value
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return fallback
    return path
}

const setPasswordUrl = (callback) => `/set-password?callbackUrl=${encodeURIComponent(callback || '/profile')}`
const completeProfileUrl = (callback) => `/complete-profile?callbackUrl=${encodeURIComponent(callback || '/profile')}`

const PrivateRoute = ({ children }) => {
    const router = useRouter()
    const auth = React.useContext(AuthContext)

    useEffect(() => {
        const protectedPrefixes = [
            '/profile',
            '/event-registration',
            '/event-registrations',
            '/submit-id',
            '/accommodation',
            '/portal',
            '/pay/',
            '/set-password',
            '/complete-profile',
        ]
        const isProtectedRoute = protectedPrefixes.some((route) =>
            router.pathname.startsWith(route)
        )

        // Never redirect public, ticket, auth, or password reset pages to login
        const isPublicAuthPage = [
            '/ticket',
            '/userLogin',
            '/userRegister',
            '/ca-login',
            '/ca-register',
            '/social-icon/register',
            '/social-icon/dashboard',
            '/forgot-password',
            '/password-reset',
            '/reset-password',
            '/user/reset_password',
            '/verify-email',
            '/send-verification',
        ].some((route) => router.pathname.startsWith(route))

        const hasStoredToken =
            typeof window !== 'undefined' &&
            Boolean(localStorage.getItem('anwesha_token')) &&
            !isTokenExpired(localStorage.getItem('anwesha_token'))

        // Someone who booked a pass without logging in pays for it there
        const isGuestPayment = router.pathname.startsWith('/pay/') && Boolean(guestPayerToken())

        if (!auth.isAuth && !hasStoredToken && isProtectedRoute && !isPublicAuthPage && !isGuestPayment) {
            const callback = encodeURIComponent(router.asPath || router.pathname)
            // Replaced, so that Back does not return to a page that sends them here again
            router.replace(`/userLogin?callbackUrl=${callback}`)
            return
        }

        // Redirect logged-in users away from the login/register page
        if (
            auth.isAuth &&
            (router.pathname === '/userLogin' ||
                router.pathname === '/userRegister')
        ) {
            const target = safeCallback(
                router.query.callbackUrl ||
                router.query.redirect ||
                router.query.returnUrl,
                '/profile'
            )
            if (auth.onboardingRequired) {
                router.replace(completeProfileUrl(target))
            } else if (auth.mustChangePassword) {
                router.replace(setPasswordUrl(target))
            } else {
                router.replace(target)
            }
            return
        }

        const isOnboardingExempt =
            BROWSING_PAGES.has(router.pathname) ||
            ONBOARDING_EXEMPT.some((route) => router.pathname.startsWith(route))
        if (auth.isAuth && auth.onboardingRequired && !isOnboardingExempt) {
            router.replace(completeProfileUrl(router.asPath))
            return
        }

        const isExempt = MUST_CHANGE_EXEMPT.some((route) => router.pathname.startsWith(route))
        if (auth.isAuth && auth.mustChangePassword && !isExempt) {
            router.replace(setPasswordUrl(router.asPath))
        }
    }, [
        auth.isAuth,
        auth.mustChangePassword,
        auth.onboardingRequired,
        router.pathname,
        router.asPath,
        router.query,
    ])

    return children
}

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [token, setToken] = useState(null)
    const router = useRouter()
    const expiryTimerRef = useRef(null)
    // The session right now. An answer that comes back for another one is too late and is ignored.
    const tokenRef = useRef(null)
    // Whose session `user` was loaded for, and which of its requests that answer came from
    const userTokenRef = useRef(null)
    const requestRef = useRef({ sent: 0, shown: 0 })

    const persistToken = useCallback((value) => {
        if (value && isTokenExpired(value)) {
            console.warn('[Auth] Attempted to persist expired token')
            value = null
        }

        tokenRef.current = value || null
        setToken(value)
        if (typeof window !== 'undefined') {
            if (value) {
                localStorage.setItem('anwesha_token', value)
            } else {
                localStorage.removeItem('anwesha_token')
            }
        }
    }, [])

    const logout = useCallback((message) => {
        if (expiryTimerRef.current) {
            clearTimeout(expiryTimerRef.current)
            expiryTimerRef.current = null
        }
        persistToken(null)
        setUser(null)
        disableGoogleAutoSelect()

        if (message) {
            toast.error(message, {
                position: 'top-right',
                autoClose: 3500,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: 'light',
            })
        }
    }, [persistToken])

    const setSession = useCallback((nextToken, nextUser) => {
        persistToken(nextToken)
        if (nextUser) {
            userTokenRef.current = tokenRef.current
            setUser((current) => ({
                ...(current || {}),
                ...nextUser,
                must_change_password: Boolean(nextUser.must_change_password),
                onboarding_required: Boolean(nextUser.onboarding_required),
            }))
        }
    }, [persistToken])

    const getAuthHeaders = useCallback(() => {
        if (!token) return {}
        return { Authorization: `Bearer ${token}` }
    }, [token])

    // Function to fetch user data and update the state
    const getUser = useCallback(async (overrideToken) => {
        const currentToken =
            overrideToken ||
            tokenRef.current ||
            (typeof window !== 'undefined'
                ? localStorage.getItem('anwesha_token')
                : null)
        if (!currentToken) {
            console.warn('[Auth] No token available for getUser')
            setUser(null)
            return null
        }

        if (isTokenExpired(currentToken)) {
            logout('Session expired. Please login again.')
            return null
        }

        // A page can ask before the token below is read from the browser's storage
        if (!tokenRef.current) tokenRef.current = currentToken
        const request = ++requestRef.current.sent

        try {
            const headers = {
                Authorization: `Bearer ${currentToken}`,
            }

            const response = await fetch(`${host}/users/profile`, {
                method: 'GET',
                headers,
                redirect: 'follow',
            })

            if (tokenRef.current !== currentToken) return null

            if (response.status === 401 || response.status === 403) {
                logout('Session expired. Please login again.')
                return null
            }

            if (!response.ok) {
                console.error(`[Auth] /users/profile returned ${response.status}`)
                // One failed refresh must not take away details that are already on screen
                if (userTokenRef.current !== currentToken) setUser(null)
                return null
            }

            const result = await response.json()
            const loaded = result.data || result
            if (tokenRef.current !== currentToken) return null
            if (request < requestRef.current.shown) return loaded
            requestRef.current.shown = request
            userTokenRef.current = currentToken
            setUser((current) =>
                keepSame(
                    current,
                    loaded?.profile_photo_url
                        ? { ...loaded, profile_photo_url: keepSignedLink(current?.profile_photo_url, loaded.profile_photo_url) }
                        : loaded
                )
            )
            return loaded
        } catch (error) {
            console.error('[Auth] Error fetching user data:', error)
            return null
        }
    }, [logout])

    const signInWithGoogleCredential = useCallback(async (credential, options = {}) => {
        try {
            // Creating an account needs a Gmail address, also through Google
            if (router.pathname === '/userRegister' && !isGmail(decodeJwt(credential)?.email)) {
                toast.error(`${PERSONAL_EMAIL_MESSAGE} Already registered? Use the sign in page.`, {
                    position: 'top-right',
                    autoClose: 6000,
                    theme: 'light',
                })
                return { ok: false, status: 0, data: {}, message: PERSONAL_EMAIL_MESSAGE }
            }
            const result = await authenticateWithGoogleIdToken(credential)
            if (!result.ok) {
                toast.error(result.message, {
                    position: 'top-right',
                    autoClose: 4500,
                    theme: 'light',
                })
                return result
            }

            const { data } = result
            setSession(data.token, data.user)
            cancelGoogleOneTap()

            if (data.email_verified_now) {
                toast.success('Signed in with Google! Your email is now verified.', {
                    position: 'top-right',
                    autoClose: 3500,
                    theme: 'light',
                })
            } else {
                toast.success('Signed in with Google!', {
                    position: 'top-right',
                    autoClose: 2500,
                    theme: 'light',
                })
            }

            const fromAuthPage =
                options.fromAuthPage ??
                (router.pathname === '/userLogin' || router.pathname === '/userRegister')

            const fallbackTarget = fromAuthPage ? '/profile' : (router.asPath || '/profile')
            const target = safeCallback(
                options.callbackUrl ||
                router.query.callbackUrl ||
                router.query.redirect ||
                router.query.returnUrl,
                fallbackTarget
            )

            const go = (url) => (fromAuthPage ? router.replace(url) : router.push(url))
            if (data.onboarding_required) {
                go(completeProfileUrl(target))
            } else if (data.user?.must_change_password) {
                go(setPasswordUrl(target))
            } else if (fromAuthPage) {
                go(target)
            } else {
                getUser(data.token)
            }

            return result
        } catch (err) {
            console.error('[Auth] Google sign-in error:', err)
            toast.error('Google Sign-In failed. Check your connection.', {
                position: 'top-right',
                autoClose: 3500,
                theme: 'light',
            })
            return { ok: false, status: 0, data: {}, message: 'Network error' }
        }
    }, [router, setSession, getUser])

    // Load token on mount & check expiry
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('anwesha_token')
            if (stored) {
                if (isTokenExpired(stored)) {
                    localStorage.removeItem('anwesha_token')
                    setToken(null)
                } else {
                    tokenRef.current = stored
                    setToken(stored)
                }
            }
        }
    }, [])

    // Fetch user data & manage auto-logout timer when token changes
    useEffect(() => {
        if (expiryTimerRef.current) {
            clearTimeout(expiryTimerRef.current)
            expiryTimerRef.current = null
        }

        if (token) {
            if (isTokenExpired(token)) {
                logout('Session expired. Please login again.')
                return
            }

            const waitForExpiry = () => {
                const remainingMs = getTokenRemainingMs(token)
                if (remainingMs > MAX_TIMER_MS) {
                    expiryTimerRef.current = setTimeout(waitForExpiry, MAX_TIMER_MS)
                } else if (remainingMs > 0) {
                    expiryTimerRef.current = setTimeout(() => {
                        logout('Session expired. Please login again.')
                    }, remainingMs)
                }
            }
            waitForExpiry()

            getUser()
        } else {
            setUser(null)
        }

        return () => {
            if (expiryTimerRef.current) {
                clearTimeout(expiryTimerRef.current)
                expiryTimerRef.current = null
            }
        }
    }, [token, getUser, logout])

    // Wire up global Google One Tap side popup whenever user is not logged in
    useEffect(() => {
        setDefaultGoogleHandler((credential) => {
            signInWithGoogleCredential(credential, {
                fromAuthPage: router.pathname === '/userLogin' || router.pathname === '/userRegister',
            })
        })
    }, [signInWithGoogleCredential, router.pathname])

    useEffect(() => {
        if (!router.isReady) return
        const hasStored =
            typeof window !== 'undefined' &&
            Boolean(localStorage.getItem('anwesha_token')) &&
            !isTokenExpired(localStorage.getItem('anwesha_token'))

        if (token || hasStored) {
            cancelGoogleOneTap()
            return
        }

        const excluded = ONE_TAP_EXCLUDED_PREFIXES.some((prefix) =>
            router.pathname.startsWith(prefix)
        )
        if (!excluded) return promptGoogleOneTapWhenIdle()
    }, [token, router.isReady, router.pathname])

    const decodedToken = useMemo(() => decodeJwt(token), [token])
    const mustChangePassword = Boolean(
        decodedToken?.must_change_password ||
        user?.must_change_password === true
    )
    const onboardingRequired = Boolean(
        decodedToken?.onboarding_required ||
        user?.onboarding_required === true
    )

    const value = useMemo(
        () => ({
            state: { user },
            setUser,
            token,
            isAuth: Boolean(token),
            mustChangePassword,
            onboardingRequired,
            setSession,
            getUser,
            persistToken,
            logout,
            getAuthHeaders,
            signInWithGoogleCredential,
            decodeJwt: () => decodeJwt(token),
        }),
        [
            user,
            token,
            mustChangePassword,
            onboardingRequired,
            setSession,
            getUser,
            persistToken,
            logout,
            getAuthHeaders,
            signInWithGoogleCredential,
        ]
    )

    return <Provider value={value}>{children}</Provider>
}

export { AuthContext, AuthProvider, PrivateRoute }
