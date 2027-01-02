import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { eventsIn, loadPublic } from './publicData'
import { keepSame } from './sameData'
import { LOW_BEDS_THRESHOLD, PASS_TIERS, STAY_VARIANTS, formatDateRange } from './fest'

const STALE_MS = 60000

export const eventTitle = (event) =>
    String(event?.name || '')
        .split('#')[0]
        .trim()

const createStore = (loader) => {
    let state = { data: null, error: '', loaded: false }
    let checkedAt = 0
    let inflight = null
    const listeners = new Set()

    // `force` also passes by the lists kept in publicData
    const load = (force = true) => {
        if (inflight) return inflight
        inflight = loader(force).then((result) => {
            checkedAt = Date.now()
            inflight = null
            // The same state again draws nothing, so the pages using it only change when there is news
            state = keepSame(
                state,
                result.ok
                    ? { data: result.data, error: '', loaded: true }
                    : { ...state, error: result.message || 'Could not load the latest details.', loaded: true }
            )
            listeners.forEach((listener) => listener(state))
            return state
        })
        return inflight
    }

    return {
        get: () => state,
        load,
        ensure: () => (!state.loaded || Date.now() - checkedAt > STALE_MS ? load(false) : Promise.resolve(state)),
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
    }
}

const useStore = (store, enabled = true) => {
    const [state, setState] = useState(store.get)

    useEffect(() => {
        const unsubscribe = store.subscribe(setState)
        setState(store.get())
        if (enabled) store.ensure()
        return unsubscribe
    }, [store, enabled])

    const refresh = useCallback(() => store.load(), [store])
    return { state, refresh }
}

const eventList = (path, force) =>
    loadPublic(path, { force }).then(
        (data) => ({ ok: true, data: eventsIn(data) }),
        () => ({ ok: false })
    )

const catalogStore = createStore(async () => {
    const result = await api.get('/fest/catalog', { auth: false })
    return result.ok ? { ok: true, data: result.data?.catalog || null } : result
})

const specialEventsStore = createStore(async (force) => {
    const result = await eventList('/events/special', force)
    if (!result.ok) return result
    const events = result.data
        .filter((event) => event && event.id && !event.parent_event_id && event.is_active !== false)
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    return { ok: true, data: events }
})

const registrableEventsStore = createStore(async (force) => {
    const result = await eventList('/events', force)
    if (!result.ok) return result
    const all = result.data.filter((event) => event && event.id && event.is_active !== false)
    const parents = new Map(all.filter((event) => event.is_parent).map((event) => [event.id, eventTitle(event)]))
    const events = all
        .filter((event) => !event.is_parent && !event.registration_link)
        .map((event) => ({
            id: event.id,
            name: eventTitle(event),
            parent: event.parent_event_id ? parents.get(event.parent_event_id) || '' : '',
            order: Number(event.order || 0),
        }))
        .sort((a, b) => a.parent.localeCompare(b.parent) || a.order - b.order || a.name.localeCompare(b.name))
    return { ok: true, data: events }
})

export const sortFestDays = (days) => [...(Array.isArray(days) ? days : [])].filter((entry) => entry && entry.day).sort((a, b) => Number(a.day) - Number(b.day))

export const sortPasses = (passes) => [...(Array.isArray(passes) ? passes : [])].sort((a, b) => PASS_TIERS.indexOf(a.tier) - PASS_TIERS.indexOf(b.tier))

export const sortStays = (variants) =>
    [...(Array.isArray(variants) ? variants : [])].sort((a, b) => STAY_VARIANTS.indexOf(a.variant) - STAY_VARIANTS.indexOf(b.variant))

export const bedsLeft = (variant, gender) => Math.max(0, Number(variant?.available?.[gender] || 0))

export const bedScarcity = (left) => {
    if (left <= 0) return { tone: 'soldout', label: 'Sold out' }
    if (left < LOW_BEDS_THRESHOLD) return { tone: 'low', label: `Only ${left} left` }
    return { tone: 'ok', label: `${left} left` }
}

/** Says which beds are gone, without numbers. With a gender it is only about the beds that person can book. */
export const bedMessage = (stay, gender) => {
    const noMale = bedsLeft(stay, 'MALE') <= 0
    const noFemale = bedsLeft(stay, 'FEMALE') <= 0
    if (noMale && noFemale) return 'No beds available'
    if (noFemale && gender !== 'MALE') return 'No female beds available'
    if (noMale && gender !== 'FEMALE') return 'No male beds available'
    return 'Beds available'
}

const minPrice = (items) => {
    const prices = items.map((item) => Number(item.price)).filter((price) => Number.isFinite(price))
    return prices.length ? Math.min(...prices) : null
}

export const deriveCatalog = (catalog) => {
    const festDays = sortFestDays(catalog?.days)
    const passes = catalog?.passes_on_sale ? sortPasses(catalog?.passes) : []
    const passesLive = Boolean(catalog?.passes_on_sale) && passes.length > 0
    const stayVariants = catalog?.accommodation?.on_sale ? sortStays(catalog.accommodation.variants) : []
    const stayOpen = stayVariants.length > 0
    const firstDay = festDays[0]
    const lastDay = festDays[festDays.length - 1]
    return {
        festDays,
        passes,
        passesLive,
        startingPrice: passesLive ? minPrice(passes) : null,
        stayVariants,
        stayOpen,
        // The fest ticket comes with a bed
        stayLive: stayOpen && passesLive,
        stayStartingPrice: stayOpen ? minPrice(stayVariants) : null,
        festStartsAt: firstDay?.opens_at || null,
        festEndsAt: lastDay?.closes_at || null,
        dateRange: firstDay?.opens_at ? formatDateRange(firstDay.opens_at, lastDay?.opens_at) : '',
        // Accommodation and food are part of the ticket only while the admin portal has accommodation switched on
        withStay: Boolean(catalog?.accommodation?.on_sale),
        // The ticket per person, with the price before the discount and the group prices
        pack: catalog?.package || null,
        // The team sets group prices in the admin panel. Without any, there are no groups to book
        hasGroups: Boolean(catalog?.package?.group_prices?.length),
        requireAadhar: Boolean(catalog?.require_aadhar_for_passes),
    }
}

export function useFestCatalog() {
    const { state, refresh } = useStore(catalogStore)
    return useMemo(
        () => ({
            catalog: state.data,
            loading: !state.loaded && !state.data,
            error: state.data ? '' : state.error,
            refresh,
            ...deriveCatalog(state.data),
        }),
        [state, refresh]
    )
}

/**
 * Keeps an already open page in step with the backend. While `active`, the shared
 * catalog is re-checked every minute and whenever the tab regains focus, so a page
 * showing "drop soon" turns live without a reload. Hidden tabs make no requests.
 */
export function useCatalogAutoRefresh(active = true) {
    useEffect(() => {
        if (!active) return undefined
        const check = () => {
            if (document.visibilityState === 'visible') catalogStore.ensure()
        }
        const id = setInterval(check, STALE_MS + 1000)
        document.addEventListener('visibilitychange', check)
        return () => {
            clearInterval(id)
            document.removeEventListener('visibilitychange', check)
        }
    }, [active])
}

export function useSpecialEvents() {
    const { state, refresh } = useStore(specialEventsStore)
    const events = state.data || []
    return {
        events,
        featured: events[0] || null,
        loading: !state.loaded && !state.data,
        error: state.data ? '' : state.error,
        refresh,
    }
}

export function useRegistrableEvents(enabled = true) {
    const { state, refresh } = useStore(registrableEventsStore, enabled)
    return {
        events: state.data || [],
        loading: enabled && !state.loaded && !state.data,
        error: state.data ? '' : state.error,
        refresh,
    }
}
