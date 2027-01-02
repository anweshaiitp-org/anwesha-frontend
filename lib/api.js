import Router from 'next/router'

export const API_HOST = process.env.NEXT_PUBLIC_HOST || '/api/backend'
export const TOKEN_KEY = 'anwesha_token'
export const SET_PASSWORD_PATH = '/set-password'
export const COMPLETE_PROFILE_PATH = '/complete-profile'

const NETWORK_MESSAGE = 'Network error. Check your connection and try again.'

export const getStoredToken = () => {
    if (typeof window === 'undefined') return null
    try {
        return window.localStorage.getItem(TOKEN_KEY)
    } catch {
        return null
    }
}

export const hasValidStoredToken = () => {
    const token = getStoredToken()
    if (!token) return false
    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
        return !payload.exp || payload.exp * 1000 > Date.now() + 5000
    } catch {
        return false
    }
}

export const safeInternalPath =(value, fallback = '/profile') => {
    const path = Array.isArray(value) ? value[0] : value
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return fallback
    return path
}

const buildUrl = (path, query) => {
    const url = `${API_HOST}${path.startsWith('/') ? path : `/${path}`}`
    if (!query) return url
    const params = new URLSearchParams()
    Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') params.append(key, String(value))
    })
    const search = params.toString()
    return search ? `${url}?${search}` : url
}

const redirectToCompleteProfile = () => {
    if (typeof window === 'undefined') return
    const current = `${window.location.pathname}${window.location.search}`
    if (window.location.pathname.startsWith(COMPLETE_PROFILE_PATH)) return
    const target = `${COMPLETE_PROFILE_PATH}?callbackUrl=${encodeURIComponent(current)}`
    // Pushed, so that Back returns to the page they were on
    Router.push(target).catch(() => window.location.assign(target))
}

const redirectToSetPassword = () => {
    if (typeof window === 'undefined') return
    const current = `${window.location.pathname}${window.location.search}`
    if (window.location.pathname.startsWith(SET_PASSWORD_PATH)) return
    const target = `${SET_PASSWORD_PATH}?callbackUrl=${encodeURIComponent(current)}`
    Router.replace(target).catch(() => window.location.assign(target))
}

const fallbackMessage = (status) => {
    if (status === 401) return 'Your session has expired. Please log in again.'
    if (status === 403) return 'You do not have access to this action.'
    if (status === 404) return 'We could not find what you were looking for.'
    if (status === 429) return 'Too many requests. Please wait a moment and try again.'
    if (status >= 500) return 'Something went wrong on our side. Please try again.'
    return 'Something went wrong. Please try again.'
}

export async function apiRequest(path, { method = 'GET', body, query, auth = true, token: ownToken, headers = {}, signal } = {}) {
    const requestHeaders = { Accept: 'application/json', ...headers }
    if (body !== undefined) requestHeaders['Content-Type'] = 'application/json'
    const token = ownToken || (auth ? getStoredToken() : null)
    if (token) requestHeaders.Authorization = `Bearer ${token}`

    let response
    try {
        response = await fetch(buildUrl(path, query), {
            method,
            headers: requestHeaders,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal,
        })
    } catch (error) {
        if (error?.name === 'AbortError') {
            return { ok: false, aborted: true, status: 0, data: {}, code: 'ABORTED', message: '' }
        }
        return { ok: false, status: 0, data: {}, code: 'NETWORK_ERROR', message: NETWORK_MESSAGE }
    }

    const data = await response.json().catch(() => ({}))
    const ok = response.ok && data.success !== false
    const result = {
        ok,
        status: response.status,
        data,
        code: data.code || null,
        message: data.message || (ok ? '' : fallbackMessage(response.status)),
        details: data.details,
    }

    // Only for something they chose to do. A page that just loads may still be looked at.
    if (response.status === 403 && data.code === 'PROFILE_COMPLETION_REQUIRED' && method !== 'GET') redirectToCompleteProfile()
    if (response.status === 403 && data.code === 'PASSWORD_CHANGE_REQUIRED') redirectToSetPassword()
    return result
}

export const api = {
    get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
    post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body: body ?? {} }),
    put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body: body ?? {} }),
    patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body: body ?? {} }),
    del: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
}

const DOCUMENT_TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }

export const documentTypeOf = (file) => DOCUMENT_TYPES[file.name.split('.').pop().toLowerCase()]

export async function uploadToSignedUrl(url, file, contentType) {
    try {
        const response = await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': contentType },
            body: file,
        })
        return response.ok
    } catch {
        return false
    }
}

export const loginUrl = (callback) => `/userLogin?callbackUrl=${encodeURIComponent(callback)}`
