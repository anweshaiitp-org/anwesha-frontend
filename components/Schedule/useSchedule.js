import { useEffect, useMemo, useState } from 'react'
import { formatDateRange } from '../../lib/fest'
import { useFestCatalog } from '../../lib/useFestCatalog'
import { buildPlannedSchedule, loadEvents } from './scheduleData'

const HOST = process.env.NEXT_PUBLIC_HOST || '/api/backend'
const FRESH_MS = 60000

// Shared by the schedule and the profile, so going from one to the other shows it at once
let saved = { at: 0, events: null }
let inflight = null

const load = () => {
    inflight =
        inflight ||
        loadEvents(HOST)
            .then((events) => {
                saved = { at: Date.now(), events }
            })
            .catch(() => {
                // Keep an answer we already have. Without one the timetable of schedule.json is enough.
                saved = { at: 0, events: saved.events || [] }
            })
            .finally(() => {
                inflight = null
            })
    return inflight
}

/** The fest days with their events. Looked up again when someone comes back to the tab after a minute. */
export default function useSchedule() {
    const { festDays, dateRange } = useFestCatalog()
    const [{ events }, setState] = useState(saved)

    useEffect(() => {
        let gone = false
        const refresh = () => {
            if (saved.events && Date.now() - saved.at < FRESH_MS) return
            load().then(() => !gone && setState(saved))
        }
        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh()
        }
        setState(saved)
        refresh()
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            gone = true
            document.removeEventListener('visibilitychange', onVisible)
        }
    }, [])

    const schedule = useMemo(
        () => buildPlannedSchedule(events || [], festDays),
        [events, festDays]
    )
    const ready = events !== null
    // Without dates from the admin, the dates of the days on the page
    const keys = schedule.days.map(({ key }) => key).filter(Boolean)
    return {
        ...schedule,
        ready,
        dateRange: dateRange || formatDateRange(keys[0], keys[keys.length - 1]),
        provisional: ready && !schedule.final,
    }
}
