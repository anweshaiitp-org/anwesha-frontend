import { useCallback, useContext, useEffect, useState } from 'react'
import { AuthContext } from '../components/authContext'
import { api } from './api'

export const HELD_STATUSES = ['ACTIVE', 'PAYMENT_DUE']

export const heldEntitlement = (entry) => (entry && HELD_STATUSES.includes(entry.status) ? entry : null)

export const leaderMemberships = (me) => (me?.memberships || []).filter((membership) => membership.role === 'LEADER')

export default function useFestMe() {
    const auth = useContext(AuthContext)
    const enabled = Boolean(auth?.isAuth) && !auth?.mustChangePassword
    const [me, setMe] = useState(null)
    const [loading, setLoading] = useState(false)

    const reload = useCallback(async () => {
        if (!enabled) {
            setMe(null)
            setLoading(false)
            return null
        }
        setLoading(true)
        const result = await api.get('/fest/me')
        if (result.ok) setMe(result.data)
        setLoading(false)
        return result.ok ? result.data : null
    }, [enabled])

    useEffect(() => {
        reload()
    }, [reload])

    return { me, loading, reload, enabled }
}
