import { API_HOST } from './api'

/**
 * The event lists, which are the same for everyone, kept in this tab for a short while. Pages share one request and can
 * show the last answer at once when someone comes back to them. Nothing about a person belongs here: no profile, ticket,
 * payment or ID status. On the server nothing is kept, because its memory is shared between visitors.
 */
const FRESH_MS = 60000
// Poster addresses in the lists stop working after 45 minutes at the earliest
const SHOW_MS = 30 * 60000

const inBrowser = typeof window !== 'undefined'
const saved = new Map()
const inflight = new Map()

/** The last answer, even if it is a few minutes old, or null. Use it for the first paint, then call loadPublic. */
export function peekPublic(path) {
    const entry = saved.get(path)
    return entry && Date.now() - entry.at < SHOW_MS ? entry.data : null
}

/** The answer, from memory if it is under a minute old. `force` always asks the backend. Throws when that fails. */
export function loadPublic(path, { force = false } = {}) {
    const entry = saved.get(path)
    if (!force && entry && Date.now() - entry.at < FRESH_MS) return Promise.resolve(entry.data)
    if (inflight.has(path)) return inflight.get(path)

    const request = fetch(`${API_HOST}${path}`, { headers: { Accept: 'application/json' } })
        .then(async (res) => {
            if (!res.ok) throw Object.assign(new Error(`Request failed (${res.status})`), { status: res.status })
            const data = await res.json()
            if (data?.success === false) throw new Error(data.message || 'Request failed')
            if (inBrowser) saved.set(path, { at: Date.now(), data })
            return data
        })
        .finally(() => inflight.delete(path))
    if (inBrowser) inflight.set(path, request)
    return request
}

/** The events in an answer, whichever name the backend gave the list. */
export const eventsIn = (data) => {
    if (Array.isArray(data)) return data
    const list = data?.events || data?.special_events || data?.specialEvents || data?.data
    return Array.isArray(list) ? list : []
}
