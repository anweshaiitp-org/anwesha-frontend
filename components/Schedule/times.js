import { DAY_END, DAY_START, dayKey, hourOn } from './scheduleData'

/* Rules about the time of an event on one fest day. `begin` and `finish` are hours, see hoursOnDay in scheduleData.
   Nothing here reads the clock, so everything can be tested. */

const FIRST_HOUR = 9
const COLUMNS_PER_HOUR = 4
// How wide a bar is at least, so its name fits
const SHORTEST = 1.5
// How long an event without a known end is shown as running
const GUESSED = 2

export const PARTS = [
    { name: 'Morning', from: 0, to: 12 },
    { name: 'Afternoon', from: 12, to: 17 },
    { name: 'Evening', from: 17, to: DAY_END + 1 },
]

export const clock = (hours) => {
    const minutes = Math.round(hours * 60)
    const hour = Math.floor(minutes / 60) % 24
    const rest = minutes % 60
    return `${hour % 12 || 12}${
        rest ? `:${String(rest).padStart(2, '0')}` : ''
    } ${hour < 12 ? 'am' : 'pm'}`
}

/** "10 am to 1 pm", "From 9 am", "Until 5 pm", "All day" */
export const timeText = ({ begin, finish }) => {
    if (begin === null || begin === undefined) return 'Time not fixed yet'
    const starts = begin > DAY_START
    const ends = finish !== null && finish < DAY_END
    if (starts && ends) return `${clock(begin)} to ${clock(finish)}`
    if (starts) return `From ${clock(begin)}`
    return ends ? `Until ${clock(finish)}` : 'All day'
}

export const isToday = (day, now) => Boolean(day.key) && day.key === dayKey(now)

export const isPast = (day, now) => Boolean(day.key) && day.key < dayKey(now)

/** 'later', 'now', 'over', or 'started' when it began a while ago and nobody told us when it ends. */
export const stateOf = ({ begin, finish }, day, now) => {
    if (isPast(day, now)) return 'over'
    if (!isToday(day, now) || begin === null || begin === undefined)
        return 'later'
    const hour = hourOn(day.key, now)
    if (hour < begin) return 'later'
    if (finish === null) return hour < begin + GUESSED ? 'now' : 'started'
    return hour < finish ? 'now' : 'over'
}

const endOf = (item) => item.finish ?? item.begin + 1

/** The first of `others` at the same time as `item`. */
export const clashOf = (item, others) =>
    typeof item.begin !== 'number'
        ? undefined
        : others.find(
              (other) =>
                  other !== item &&
                  other.id !== item.id &&
                  typeof other.begin === 'number' &&
                  other.begin < endOf(item) &&
                  item.begin < endOf(other)
          )

const placeOf = (slot) => slot.venues.join(', ') || 'Place not fixed yet'

/**
 * Where every timed event goes in the day planner: one row per place, and another line in that row for events that
 * overlap. Columns are quarter hours, the first grid column holds the names of the places.
 */
export const planOf = (slots) => {
    const timed = slots.filter((slot) => typeof slot.begin === 'number')
    if (timed.length === 0) return null
    const begins = timed
        .map((slot) => slot.begin)
        .filter((begin) => begin > DAY_START)
    const ends = timed
        .filter((slot) => slot.finish !== DAY_END)
        .map((slot) =>
            Math.max(slot.finish ?? slot.begin + GUESSED, slot.begin + SHORTEST)
        )
    const open = Math.floor(Math.min(FIRST_HOUR, ...begins))
    const close = Math.ceil(Math.max(open + 9, ...ends))
    const hours = close - open
    const column = (hour) =>
        Math.round(
            (Math.min(Math.max(hour, open), close) - open) * COLUMNS_PER_HOUR
        ) + 2

    const places = []
    const byPlace = new Map()
    const bars = timed.map((slot) => {
        const name = placeOf(slot)
        if (!byPlace.has(name)) {
            byPlace.set(name, { name, lines: [] })
            places.push(byPlace.get(name))
        }
        const { lines } = byPlace.get(name)
        const from = column(slot.begin)
        const to = Math.max(
            column(slot.finish ?? slot.begin + GUESSED),
            from + SHORTEST * COLUMNS_PER_HOUR
        )
        let line = lines.findIndex((end) => end <= from)
        if (line < 0) line = lines.length
        lines[line] = to
        return { slot, place: name, line, from, to }
    })

    let row = 2
    for (const place of places) {
        place.row = row
        place.span = place.lines.length
        row += place.span
    }
    return {
        open,
        hours,
        columns: hours * COLUMNS_PER_HOUR,
        places: places.map(({ name, row: at, span }) => ({
            name,
            area: `${at} / 1 / span ${span} / -1`,
        })),
        bars: bars.map(({ slot, place, line, from, to }) => ({
            slot,
            place,
            area: `${byPlace.get(place).row + line} / ${from} / auto / ${to}`,
        })),
        hourMarks: Array.from({ length: hours }, (_, i) => ({
            name: clock(open + i),
            area: `1 / ${
                i * COLUMNS_PER_HOUR + 2
            } / auto / span ${COLUMNS_PER_HOUR}`,
        })),
    }
}

/** How far the "now" line is through the planner, 0 to 1, or null when it is outside. */
export const nowIn = (plan, day, now) => {
    if (!plan || !isToday(day, now)) return null
    const at = (hourOn(day.key, now) - plan.open) / plan.hours
    return at >= 0 && at <= 1 ? at : null
}

/** A few events for the short schedule: what is on and next today, otherwise what matters most to this person. */
export const pickFew = (day, now, isOwn, count = 5) => {
    if (isToday(day, now)) {
        const open = day.slots
            .map((slot) => ({ slot, state: stateOf(slot, day, now) }))
            .filter(({ state }) => state === 'now' || state === 'later')
        return [
            ...open.filter(({ state }) => state === 'now'),
            ...open.filter(({ state }) => state === 'later'),
        ]
            .slice(0, count)
            .map(({ slot }) => slot)
    }
    const rank = (slot) => (isOwn(slot) ? 0 : slot.kind === 'show' ? 1 : 2)
    const chosen = new Set(
        [...day.slots].sort((a, b) => rank(a) - rank(b)).slice(0, count)
    )
    return day.slots.filter((slot) => chosen.has(slot))
}
