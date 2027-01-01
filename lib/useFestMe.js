import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../components/authContext'
import { api } from './api'
import { keepSame } from './sameData'

export const HELD_STATUSES = ['ACTIVE', 'PAYMENT_DUE']

export const heldEntitlement = (entry) => (entry && HELD_STATUSES.includes(entry.status) ? entry : null)

export const leaderMemberships = (me) => (me?.memberships || []).filter((membership) => membership.role === 'LEADER')

export default function useFestMe() {
    const auth = useContext(AuthContext)
    const enabled = Boolean(auth?.isAuth) && !auth?.mustChangePassword && !auth?.onboardingRequired
    const [me, setMe] = useState(null)
    const [loading, setLoading] = useState(false)
    // Only the newest request may change the page, so a late answer cannot bring back old details
    const newest = useRef(0)

    const reload = useCallback(async () => {
        const request = ++newest.current
        if (!enabled) {
            setMe(null)
            setLoading(false)
            return null
        }
        setLoading(true)
        const result = await api.get('/fest/me')
        if (request === newest.current) {
            if (result.ok) setMe((current) => keepSame(current, result.data))
            setLoading(false)
        }
        return result.ok ? result.data : null
    }, [enabled])

    useEffect(() => {
        reload()
    }, [reload])

    return { me, loading, reload, enabled }
}
