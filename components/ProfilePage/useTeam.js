import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

const JOINED = ['PENDING', 'REGISTERED']

/**
 * How many members a contingent has and how many event entries, for its leader. Nothing is asked for anyone else.
 * It is null until both are known, and stays null when they cannot be read.
 */
export default function useTeam(formId) {
    const [team, setTeam] = useState(null)

    useEffect(() => {
        setTeam(null)
        if (!formId) return undefined
        const controller = new AbortController()
        const { signal } = controller
        const path = `/portal/${encodeURIComponent(formId)}`
        Promise.all([
            api.get(path, { signal }),
            api.get(`${path}/events`, { signal }),
        ]).then(([overview, entries]) => {
            if (signal.aborted || !overview.ok || !entries.ok) return
            setTeam({
                href: path,
                members: (overview.data.members || []).filter((member) =>
                    JOINED.includes(member.status)
                ).length,
                entries:
                    (entries.data.solo_registrations || []).length +
                    (entries.data.teams || []).length,
            })
        })
        return () => controller.abort()
    }, [formId])

    return team
}
