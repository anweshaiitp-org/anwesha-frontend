// Only for getServerSideProps: reads the published events straight from the backend.
import { matchesEventAddress } from './eventAddress'

const BACKEND = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '')
const FRESH_MS = 60000
const TIMEOUT_MS = 6000

let saved = { at: 0, events: null }

/** The answer of the backend, or null when it says that there is no such thing. Throws when it does not answer. */
const get = async (path) => {
    if (!BACKEND) throw new Error('BACKEND_URL is not set')
    const res = await fetch(`${BACKEND}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`${path} failed (${res.status})`)
    return res.json()
}

const listOf = (data) =>
    Array.isArray(data) ? data : data?.events || data?.special_events || data?.specialEvents || data?.data || []

/** Every published event, special ones included. */
export async function getPublishedEvents() {
    if (saved.events && Date.now() - saved.at < FRESH_MS) return saved.events
    const [events, special] = await Promise.all([get('/events'), get('/events/special')])
    const byId = new Map()
    for (const event of [...listOf(events), ...listOf(special)]) {
        const id = event.id || event._id
        if (id && !byId.has(id)) byId.set(id, event)
    }
    saved = { at: Date.now(), events: [...byId.values()] }
    return saved.events
}

/** One published event with its sub-events, found by id or by name. Null when it does not exist. */
export async function getPublishedEvent(address) {
    const events = await getPublishedEvents()
    const listed = events.find((event) => matchesEventAddress(event, address))
    if (listed && (!listed.is_parent || Array.isArray(listed.sub_events))) return listed
    const data = await get(`/events/${encodeURIComponent(listed?.id || listed?._id || address)}`)
    const detailed = data?.event || data?.data
    return detailed?.name ? { ...listed, ...detailed } : listed || null
}

/** Next.js asks for data only when someone moves between pages; the browser then loads the events itself. */
export const isPageChange = (req) => Boolean(req.headers['x-nextjs-data'])

export const cacheFor = (res, seconds) =>
    res.setHeader('Cache-Control', `public, s-maxage=${seconds}, stale-while-revalidate=${seconds * 5}`)
