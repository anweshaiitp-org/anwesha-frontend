import { useCallback, useContext, useEffect, useState } from 'react'
import { AuthContext } from '../components/authContext'
import { venuesOf } from '../components/Schedule/scheduleData'
import { api } from './api'

const FRESH_MS = 60000
// A page that must be right just after a payment or an upload asks again unless the answer is this young
const JUST_NOW_MS = 3000
const NOTHING = { me: null, registrations: null, ticket: null, error: '' }

// One answer for the profile and the schedule, kept in memory only and only for the account that asked
let saved = { token: null, at: 0, data: NOTHING }
let inflight = null

const nameOf = (registration) =>
    String(registration.event_name || '')
        .split('#')[0]
        .trim() || 'Event'

const PAYABLE = ['PENDING', 'UNPAID', 'FAILED']

const readRegistration = (registration) => {
    const payment = String(registration.payment_status || '').toUpperCase()
    return {
        key: registration.team_id || registration.event_id,
        id: registration.event_id,
        teamId: registration.team_id || null,
        team: registration.team_name || '',
        title: nameOf(registration),
        venue:
            registration.venue === 'TBA'
                ? ''
                : venuesOf(registration.venue).join(', '),
        start_time: registration.start_time || null,
        end_time: registration.end_time || null,
        fee: Number(registration.registration_fee || 0),
        paid: Number(registration.amount_paid || 0),
        due: !registration.payment_done && PAYABLE.includes(payment),
        cancelled:
            payment === 'CANCELLED' ||
            registration.registration_status === 'CANCELLED',
    }
}

const readRegistrations = (data) => {
    // Special events without a time are old pass records, not something to go to
    const special = (data?.registered_special_events || []).filter(
        (entry) => entry.start_time
    )
    const seen = new Map()
    for (const entry of [...(data?.registered_events || []), ...special]) {
        if (!entry?.event_id) continue
        const registration = readRegistration(entry)
        if (!registration.cancelled && !seen.has(registration.key))
            seen.set(registration.key, registration)
    }
    return [...seen.values()]
}

const load = (token) => {
    if (inflight?.token === token) return inflight.promise
    const before = saved.token === token ? saved.data : NOTHING
    const promise = Promise.all([
        api.get('/fest/me'),
        api.get('/registration/my'),
    ]).then(([mine, events]) => {
        if (inflight?.promise === promise) inflight = null
        const data = {
            me: mine.ok ? mine.data : before.me,
            registrations: events.ok
                ? readRegistrations(events.data)
                : before.registrations,
            ticket: events.ok ? events.data?.ticket || null : before.ticket,
            error: mine.ok && events.ok ? '' : mine.message || events.message,
        }
        // Someone else may have signed in meanwhile
        if (!inflight || inflight.token === token)
            saved = { token, at: data.error ? 0 : Date.now(), data }
        return data
    })
    inflight = { token, promise }
    return promise
}

/**
 * What the signed-in person has: `me` (pass, stay, orders, teams), `registrations` and `ticket`.
 * It is read again when the person comes back to the tab after a minute. With `fresh` it is also read again every time
 * the page opens, while the last answer is already shown.
 */
export function useMyFest({ fresh: mustBeFresh = false } = {}) {
    const auth = useContext(AuthContext)
    const token = auth?.mustChangePassword ? null : auth?.token || null
    const [state, setState] = useState(() =>
        token && saved.token === token
            ? { token, data: saved.data }
            : { token: null, data: NOTHING }
    )

    const reload = useCallback(async () => {
        if (!token) return
        await load(token)
        if (saved.token === token) setState({ token, data: saved.data })
    }, [token])

    useEffect(() => {
        if (!token) {
            saved = { token: null, at: 0, data: NOTHING }
            return undefined
        }
        if (saved.token === token) setState({ token, data: saved.data })
        const refresh = (limit) => {
            if (saved.token !== token || Date.now() - saved.at > limit) reload()
        }
        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh(FRESH_MS)
        }
        refresh(mustBeFresh ? JUST_NOW_MS : FRESH_MS)
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
    }, [token, reload, mustBeFresh])

    const current = Boolean(token) && state.token === token
    const data = current ? state.data : NOTHING
    return {
        ...data,
        enabled: Boolean(token),
        loading: Boolean(token) && !current,
        reload,
    }
}
