import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../components/authContext'
import { keepSame } from './sameData'
import { DEFAULT_SELECTION_LIMIT, fetchMyWorkshops, fetchWorkshops, normalizeRegistrations, normalizeWorkshopCatalog, normalizeWorkshopOrders } from './workshops'

const LIVE_REFRESH_MS = 60000
const FOCUS_REFRESH_GAP_MS = 5000
const NONE = []

export function useWorkshopCatalog() {
    const [state, setState] = useState({ workshops: [], selectionLimit: DEFAULT_SELECTION_LIMIT, loaded: false, error: '' })
    const mounted = useRef(true)

    const refresh = useCallback(async () => {
        const result = await fetchWorkshops()
        if (!mounted.current) return
        setState((current) =>
            result.ok
                ? { ...normalizeWorkshopCatalog(result.data), loaded: true, error: '' }
                : { ...current, loaded: true, error: result.message || 'Could not load workshops.' }
        )
    }, [])

    useEffect(() => {
        mounted.current = true
        refresh()
        return () => {
            mounted.current = false
        }
    }, [refresh])

    return {
        workshops: state.workshops,
        selectionLimit: state.selectionLimit,
        loading: !state.loaded,
        error: state.workshops.length ? '' : state.error,
        refresh,
    }
}

export function useMyWorkshops({ live = false } = {}) {
    const auth = useContext(AuthContext)
    const token = auth?.token || null
    const enabled = Boolean(token) && !auth?.mustChangePassword
    const [data, setData] = useState({ key: null, registrations: [], orders: [], error: '' })
    const inflight = useRef(null)
    const lastLoaded = useRef(0)
    const mounted = useRef(true)

    const reload = useCallback(() => {
        if (!enabled) return Promise.resolve([])
        if (inflight.current?.token === token) return inflight.current.promise
        const promise = fetchMyWorkshops().then((result) => {
            if (inflight.current?.promise === promise) inflight.current = null
            lastLoaded.current = Date.now()
            if (!mounted.current || result.aborted) return []
            const registrations = result.ok ? normalizeRegistrations(result.data) : null
            setData((current) =>
                keepSame(
                    current,
                    registrations
                        ? { key: token, registrations, orders: normalizeWorkshopOrders(result.data), error: '' }
                        : {
                              key: token,
                              registrations: current.key === token ? current.registrations : [],
                              orders: current.key === token ? current.orders : [],
                              error: result.message,
                          }
                )
            )
            return registrations || []
        })
        inflight.current = { token, promise }
        return promise
    }, [enabled, token])

    useEffect(() => {
        mounted.current = true
        reload()
        return () => {
            mounted.current = false
        }
    }, [reload])

    useEffect(() => {
        if (!live || !enabled) return undefined
        let timer = null
        const stop = () => {
            if (timer) clearInterval(timer)
            timer = null
        }
        const start = () => {
            stop()
            timer = setInterval(reload, LIVE_REFRESH_MS)
        }
        const refreshIfStale = () => {
            if (Date.now() - lastLoaded.current >= FOCUS_REFRESH_GAP_MS) reload()
        }
        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                refreshIfStale()
                start()
            } else {
                stop()
            }
        }
        if (document.visibilityState === 'visible') start()
        document.addEventListener('visibilitychange', onVisibility)
        window.addEventListener('focus', refreshIfStale)
        return () => {
            stop()
            document.removeEventListener('visibilitychange', onVisibility)
            window.removeEventListener('focus', refreshIfStale)
        }
    }, [live, enabled, reload])

    const current = enabled && data.key === token
    return {
        enabled,
        registrations: current ? data.registrations : NONE,
        orders: current ? data.orders : NONE,
        loading: enabled && !current,
        error: current ? data.error : '',
        reload,
    }
}
