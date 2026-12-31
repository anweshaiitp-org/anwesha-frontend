import { API_HOST } from './api'

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''

export const ONE_TAP_EXCLUDED_PREFIXES = [
    '/ca-login',
    '/ca-register',
    '/social-icon/register',
    '/social-icon/dashboard',
    '/verify-email',
    '/send-verification',
    '/reset-password',
    '/password-reset',
    '/forgot-password',
    '/user/reset_password',
    '/complete-profile',
    '/set-password',
]

let gsiScriptPromise = null
let initializedClientId = null
let defaultCredentialHandler = null
let overrideCredentialHandler = null

export const loadGoogleIdentityScript = () => {
    if (typeof window === 'undefined') return Promise.resolve(false)
    if (window.google?.accounts?.id) return Promise.resolve(true)
    if (gsiScriptPromise) return gsiScriptPromise

    gsiScriptPromise = new Promise((resolve) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
        if (existing) {
            existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)), { once: true })
            existing.addEventListener('error', () => resolve(false), { once: true })
            return
        }

        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.onload = () => resolve(Boolean(window.google?.accounts?.id))
        script.onerror = () => resolve(false)
        document.head.appendChild(script)
    })

    return gsiScriptPromise
}

export const setDefaultGoogleHandler = (handler) => {
    defaultCredentialHandler = handler
}

export const setOverrideGoogleHandler = (handler) => {
    overrideCredentialHandler = handler
}

export const ensureGoogleInitialized = async () => {
    if (!GOOGLE_CLIENT_ID) return false
    const loaded = await loadGoogleIdentityScript()
    if (!loaded || !window.google?.accounts?.id) return false

    if (initializedClientId !== GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (response) => {
                const handler = overrideCredentialHandler || defaultCredentialHandler
                if (typeof handler === 'function' && response?.credential) {
                    handler(response.credential)
                }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
            use_fedcm_for_prompt: true,
        })
        initializedClientId = GOOGLE_CLIENT_ID
    }
    return true
}

export const promptGoogleOneTap = async () => {
    const ready = await ensureGoogleInitialized()
    if (!ready || !window.google?.accounts?.id) return
    try {
        window.google.accounts.id.prompt()
    } catch (err) {
        console.warn('[GoogleAuth] One Tap prompt skipped:', err)
    }
}

/** Asks once the page has loaded and is quiet, so that Google's script does not slow it down. Returns a cancel function. */
export const promptGoogleOneTapWhenIdle = () => {
    let timer = null
    let idle = null
    const ask = () => {
        timer = setTimeout(() => {
            if (window.requestIdleCallback) idle = window.requestIdleCallback(promptGoogleOneTap, { timeout: 2000 })
            else promptGoogleOneTap()
        }, 1000)
    }
    if (document.readyState === 'complete') ask()
    else window.addEventListener('load', ask, { once: true })
    return () => {
        window.removeEventListener('load', ask)
        clearTimeout(timer)
        if (idle !== null) window.cancelIdleCallback(idle)
    }
}

export const cancelGoogleOneTap = () => {
    if (typeof window === 'undefined') return
    try {
        window.google?.accounts?.id?.cancel?.()
    } catch {
        // ignore
    }
}

export const disableGoogleAutoSelect = () => {
    if (typeof window === 'undefined') return
    try {
        window.google?.accounts?.id?.disableAutoSelect?.()
    } catch {
        // ignore
    }
}

export async function authenticateWithGoogleIdToken(idToken) {
    const response = await fetch(`${API_HOST}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken }),
    })

    const data = await response.json().catch(() => ({}))
    return {
        ok: response.ok && data.success === true,
        status: response.status,
        data,
        message: data.message || 'Google Sign-In failed. Please try again.',
    }
}
