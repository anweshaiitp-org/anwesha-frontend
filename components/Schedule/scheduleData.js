import { normalizeEvent } from '../Events/eventsData'
import {
    formatDate,
    formatDayDate,
    formatTime,
    istDateKey,
} from '../../lib/fest'
import plan from './schedule.json'

const HOUR = 3600000
const FEST_DAYS = 3
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']

// Venue names as visitors know them, for the short forms the events team uses.
const VENUE_NAMES = {
    clh: 'Central Lecture Hall',
    sac: 'Student Activity Centre',
    block9: 'Block 9',
    tut9: 'Block 9',
    nssroom: 'NSS Room',
}

export const venuesOf = (raw) =>
    String(raw || '')
        .split('/')
        .map((part) => part.trim())
        .filter(Boolean)
        .map(
            (part) =>
                VENUE_NAMES[part.toLowerCase().replace(/[^a-z0-9]/g, '')] ||
                part
        )

const toMs = (value) => {
    const ms = value ? new Date(value).getTime() : NaN
    return Number.isNaN(ms) ? null : ms
}

// Anything before 5 AM belongs to the night before.
export const DAY_START = 5
export const DAY_END = 24 + DAY_START
export const dayKey = (ms) => istDateKey(ms - DAY_START * HOUR)

/** Hours since midnight of a fest day: 14.5 is 2:30 pm, 25 is 1 am in the night after it. */
export const hourOn = (key, ms) =>
    (ms - new Date(`${key}T00:00:00+05:30`).getTime()) / HOUR

/**
 * The part of an event that falls on one fest day, or null. An event that began earlier begins at DAY_START, one that
 * goes on ends at DAY_END. `finish` is null when no end is known.
 */
export const hoursOnDay = (key, startTime, endTime) => {
    const start = toMs(startTime)
    if (!key || start === null) return null
    const end = Math.max(toMs(endTime) || 0, start)
    if (key < dayKey(start) || key > dayKey(end)) return null
    const last = key === dayKey(end) ? hourOn(key, end) : DAY_END
    return {
        begin: key === dayKey(start) ? hourOn(key, start) : DAY_START,
        finish: end === start ? null : last,
    }
}

const SHOW =
    /\b(pro ?(nite|night)s?|concert|dj|ceremony|(music|star|closing) night)\b/i

/** Competition, show or workshop, for the colours and filters. */
const kindOf = (title, about, isSpecial) => {
    if (/workshop/i.test(`${title} ${about}`)) return 'workshop'
    return isSpecial || SHOW.test(title) ? 'show' : 'competition'
}
const timeLabel = (ms) => formatTime(ms).toUpperCase()
const hourLabel = (hours) => {
    const minutes = Math.round(hours * 60)
    const hour = Math.floor(minutes / 60) % 24
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${
        hour < 12 ? 'AM' : 'PM'
    }`
}

/* ---------- live data: the same endpoints as the events page ---------- */

const listOf = (data) => {
    if (Array.isArray(data)) return data
    return (
        data?.events ||
        data?.special_events ||
        data?.specialEvents ||
        data?.data ||
        []
    )
}

const get = async (url) => {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) throw new Error(`Request failed (${res.status})`)
    return listOf(await res.json())
}

/** Every published event, special ones included. An empty list means nothing is published yet. */
export async function loadEvents(host) {
    const [events, special] = await Promise.all([
        get(`${host}/events`),
        get(`${host}/events/special`).catch(() => []),
    ])
    const byId = new Map()
    for (const raw of [...events, ...special]) {
        const event = normalizeEvent(raw, '', false)
        if (!byId.has(event.id)) byId.set(event.id, event)
    }
    return [...byId.values()]
}

/* ---------- days ---------- */

const summarise = (day) => {
    const order = (slot) => slot.order ?? Infinity
    const slots = [...day.slots].sort(
        (a, b) => order(a) - order(b) || a.title.localeCompare(b.title)
    )
    const groups = []
    for (const slot of slots) {
        const last = groups[groups.length - 1]
        if (last && last.time === slot.time) last.slots.push(slot)
        else groups.push({ time: slot.time, slots: [slot] })
    }
    const timed = slots.filter((slot) => slot.from)
    const latest = timed.reduce(
        (max, slot) => (!max || slot.to.order > max.order ? slot.to : max),
        null
    )
    const venues = [...new Set(slots.flatMap((slot) => slot.venues))]
    return {
        ...day,
        slots,
        groups,
        venues,
        venuesPending: slots.some((slot) => slot.venues.length === 0),
        count: slots.length,
        hours:
            timed.length && latest.order > timed[0].order
                ? `${timed[0].from} to ${latest.label}`
                : timed[0]?.from || '',
    }
}

const emptyDays = (festDays) => {
    const dated = festDays.filter((entry) => toMs(entry.opens_at))
    if (dated.length === 0)
        return Array.from({ length: FEST_DAYS }, (_, i) => ({
            number: i + 1,
            key: '',
            date: '',
        }))
    return dated.map((entry) => ({
        number: Number(entry.day),
        key: dayKey(toMs(entry.opens_at)),
        date: formatDate(entry.opens_at),
    }))
}

const named = (day) => ({
    slots: [],
    ...day,
    name: `Day ${NUMBERS[day.number - 1] || day.number}`,
})

export function buildSchedule(events, festDays = []) {
    // A parent event is only a heading when its sub-events have their own times.
    const timedParents = new Set(
        events
            .filter((ev) => ev.parent_event_id && toMs(ev.start_time))
            .map((ev) => ev.parent_event_id)
    )
    const titles = new Map(events.map((ev) => [ev.id, ev.title]))
    const shown = events.filter(
        (ev) =>
            !timedParents.has(ev.id) &&
            (!ev.parent_event_id || toMs(ev.start_time))
    )

    const entry = (ev) => ({
        id: ev.id,
        title: ev.title,
        category:
            titles.get(ev.parent_event_id) || ev.subtitle || ev.primaryCategory,
        venues: venuesOf(ev.venue),
        href: ev.href,
        kind: kindOf(
            ev.title,
            [ev.subtitle, ...ev.categories].join(' '),
            ev.is_special
        ),
    })

    const online = shown.filter((ev) => ev.mode === 'Online')
    const onCampus = shown.filter((ev) => ev.mode !== 'Online')
    const timed = onCampus.filter((ev) => toMs(ev.start_time))

    let days = emptyDays(festDays)
    if (!days[0].key && timed.length > 0) {
        // The fest dates aren't published yet, so take them from the events themselves.
        const keys = [
            ...new Set(timed.map((ev) => dayKey(toMs(ev.start_time)))),
        ].sort()
        days = keys.map((key, i) => ({
            number: i + 1,
            key,
            date: formatDate(`${key}T12:00:00+05:30`),
        }))
    }
    days = days.map(named)

    const otherDates = []
    for (const ev of timed) {
        const start = toMs(ev.start_time)
        const end = Math.max(toMs(ev.end_time) || 0, start)
        const firstKey = dayKey(start)
        const lastKey = dayKey(end)
        let placed = false
        for (const day of days) {
            if (day.key < firstKey || day.key > lastKey) continue
            placed = true
            const starts = day.key === firstKey
            const ends = day.key === lastKey
            day.slots.push({
                ...entry(ev),
                ...hoursOnDay(day.key, start, end),
                order: starts ? start : -1,
                time: starts ? timeLabel(start) : 'Ongoing',
                until:
                    end === start
                        ? ''
                        : ends
                        ? timeLabel(end)
                        : formatDayDate(end),
                from: starts ? timeLabel(start) : '',
                to: ends
                    ? { order: end, label: timeLabel(end) }
                    : { order: start, label: timeLabel(start) },
            })
        }
        if (!placed)
            otherDates.push({
                ...entry(ev),
                note: `${formatDayDate(start)}, ${timeLabel(start)}`,
            })
    }

    return {
        days: days.map(summarise),
        total: shown.length,
        online: online.map((ev) => ({
            ...entry(ev),
            by: ev.club ? `By ${ev.club}` : ev.subtitle || ev.primaryCategory,
            note: ev.dateLabel,
        })),
        otherDates,
        unslotted: onCampus.filter((ev) => !toMs(ev.start_time)).map(entry),
    }
}

/* ---------- the timetable in schedule.json ----------
 * This is the file to update when times and places are fixed. For every event:
 *   title      the name on the page
 *   eventName  only when the event page has another name for it
 *   category   a few words about it
 *   start, end "14:30" (24 hours, Indian time), or "" while it is not fixed. An end before the start is after midnight.
 *   venue      "CLH", or "CLH / Block 9" for two places, or "" while it is not fixed
 *   kind       only to correct the colour: "competition", "show" or "workshop"
 * Online events and events without a day also have a `poster`, a picture in /public, or "" for a coloured cover.
 * A day with "published": false shows "Schedule coming soon", its events stay in the file but not on the page.
 * Set "final" to true to take away the message that times can change.
 */

/** Hours since midnight of the fest day, or null. Before 5 AM is the night after it. */
const hoursOf = (time, title) => {
    if (!time) return null
    const [, h, m] = /^(\d{1,2}):(\d{2})$/.exec(time) || []
    if (!h || h > 23 || m > 59) {
        console.warn(`schedule.json: "${time}" of ${title} is not a time`)
        return null
    }
    const hours = Number(h) + m / 60
    return hours < DAY_START ? hours + 24 : hours
}

const plain = (name) =>
    String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')

/**
 * The timetable of the file. Events of the backend with the same name give their id and link, so "Yours" and the event
 * page work. Events that are only in the backend are added with their own times.
 */
export function buildPlannedSchedule(events, festDays = []) {
    const byName = new Map()
    for (const ev of events)
        for (const name of [ev.title, ev.rawName])
            if (plain(name) && !byName.has(plain(name)))
                byName.set(plain(name), ev)
    const used = new Set()
    const entry = (item) => {
        const live =
            byName.get(plain(item.eventName)) || byName.get(plain(item.title))
        if (live) used.add(live.id)
        return {
            id: live?.id || item.title,
            title: item.title,
            category: item.category,
            poster: item.poster || '',
            venues: venuesOf(item.venue),
            href:
                live?.href ||
                `/events/${encodeURIComponent(item.eventName || item.title)}`,
            kind:
                item.kind ||
                kindOf(item.title, item.category, live?.is_special),
        }
    }

    const planned = new Map(
        plan.days.map(({ day, events: items }) => [
            day,
            items.map((item) => {
                const begin = hoursOf(item.start, item.title)
                const end = hoursOf(item.end, item.title)
                const finish =
                    begin === null || end === null
                        ? null
                        : Math.min(end < begin ? end + 24 : end, DAY_END)
                return { ...entry(item), begin, finish }
            }),
        ])
    )
    const online = plan.online.map((item) => ({
        ...entry(item),
        by: `By ${item.club}`,
        note: '',
    }))
    const unslotted = plan.dayNotFixed.map(entry)

    const dated = festDays.some((day) => toMs(day.opens_at))
        ? festDays
        : plan.days.map(({ day, date }) => ({
              day,
              opens_at: date && `${date}T09:00:00+05:30`,
          }))
    const rest = buildSchedule(
        events.filter((ev) => !used.has(ev.id)),
        dated
    )
    const hidden = new Set(
        plan.days.filter((day) => !day.published).map(({ day }) => day)
    )
    const days = rest.days.map((day) => {
        if (hidden.has(day.number)) return summarise({ ...day, slots: [] })
        const midnight = toMs(`${day.key}T00:00:00+05:30`) || 0
        const slots = (planned.get(day.number) || []).map((slot) => {
            const label = (hours) =>
                hours === null
                    ? null
                    : {
                          order: midnight + hours * HOUR,
                          label: hourLabel(hours),
                      }
            const start = label(slot.begin)
            const end = label(slot.finish)
            return {
                ...slot,
                order: start?.order,
                time: start?.label || 'Time TBA',
                until: end?.label || '',
                from: start?.label || '',
                to: end || start,
            }
        })
        return summarise({ ...day, slots: [...slots, ...day.slots] })
    })
    return {
        ...rest,
        days,
        total: new Set(
            [
                ...days.flatMap((day) => day.slots),
                ...online,
                ...unslotted,
                ...rest.online,
                ...rest.otherDates,
                ...rest.unslotted,
            ].map(({ id }) => id)
        ).size,
        online: [...online, ...rest.online],
        unslotted: [...unslotted, ...rest.unslotted],
        final: plan.final,
    }
}

/** The fest day it is right now, or null outside the fest. */
export const currentDay = (days, now = Date.now()) =>
    days.find((day) => day.key && day.key === dayKey(now))?.number || null
