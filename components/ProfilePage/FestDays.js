import { useState } from 'react'
import Link from 'next/link'
import { Card, Tag, festStyles } from '../FestPage'
import {
    clock,
    isPast,
    isToday,
    pickFew,
    stateOf,
    timeText,
} from '../Schedule/times'
import { DAY_END, DAY_START } from '../Schedule/scheduleData'
import styles from './ProfilePage.module.css'

const ACCENTS = ['#ffa31a', '#ef0f7e', '#0a9aa6']
const MOST = 4

const dayPart = (day, options) =>
    day.key
        ? new Date(`${day.key}T12:00:00+05:30`).toLocaleDateString('en-IN', {
              timeZone: 'Asia/Kolkata',
              ...options,
          })
        : ''

function PayLink({ item, busy, onRun }) {
    if (!item.due) return null
    return (
        <button
            type="button"
            className={festStyles.link}
            disabled={busy}
            onClick={() => onRun({ run: 'event', event: item })}
        >
            Pay now
        </button>
    )
}

/** The person's own events, one card for each day. */
export function FestDays({ view, now, busy, onRun }) {
    const { emptyDay } = view
    return (
        <section aria-labelledby="days-title">
            <div className={festStyles.headrow}>
                <h2 id="days-title" className={festStyles.title}>
                    Your fest days
                </h2>
                <Link
                    className={`${festStyles.link} ${festStyles.light}`}
                    href="/schedule"
                >
                    See the full schedule
                </Link>
            </div>
            <div className={styles.days} data-rise>
                {view.byDay.map(({ day, items }, i) => {
                    const past = isPast(day, now)
                    const week = dayPart(day, { weekday: 'long' })
                    return (
                        <Card
                            key={day.number}
                            accent={ACCENTS[i % ACCENTS.length]}
                            className={`${styles.day} ${
                                past ? styles.gone : ''
                            }`}
                        >
                            <h3 className={styles.date}>
                                <b>
                                    {dayPart(day, { day: 'numeric' }) ||
                                        day.number}
                                </b>
                                <span>
                                    {isToday(day, now)
                                        ? `Today, day ${day.number}`
                                        : `Day ${day.number}`}
                                    <br />
                                    {[week, past && 'finished']
                                        .filter(Boolean)
                                        .join(', ')}
                                </span>
                            </h3>
                            <ul>
                                {items.slice(0, MOST).map((item) => (
                                    <li key={item.key}>
                                        <p>{timeText(item)}</p>
                                        <b>{item.title}</b>
                                        <p>
                                            {item.venue ||
                                                'Place not fixed yet'}
                                        </p>
                                        <Tag tone={item.label.tone}>
                                            {item.label.text}
                                        </Tag>{' '}
                                        <PayLink
                                            item={item}
                                            busy={busy}
                                            onRun={onRun}
                                        />
                                        {item.clash && (
                                            <p className={styles.clash}>
                                                Same time as {item.clash}
                                            </p>
                                        )}
                                    </li>
                                ))}
                                {items.length > MOST && (
                                    <li>
                                        <Link
                                            className={festStyles.link}
                                            href={`/schedule?day=${day.number}`}
                                        >
                                            See all {items.length}
                                        </Link>
                                    </li>
                                )}
                                {items.length === 0 && (
                                    <li>
                                        <b>{emptyDay.title}</b>
                                        {emptyDay.text && (
                                            <p>{emptyDay.text}</p>
                                        )}
                                        {emptyDay.link && !past && (
                                            <Link
                                                className={festStyles.link}
                                                href={emptyDay.href}
                                            >
                                                {emptyDay.link}
                                            </Link>
                                        )}
                                    </li>
                                )}
                            </ul>
                        </Card>
                    )
                })}
            </div>
            {view.others.length > 0 && (
                <ul className={styles.others}>
                    {view.others.map((item) => (
                        <li key={item.key} className={styles.early}>
                            <div>
                                <b>{item.title}</b>
                                <p>
                                    {item.start_time
                                        ? `${dayPartOf(item.start_time)}${
                                              item.venue
                                                  ? `, ${item.venue}`
                                                  : ''
                                          }`
                                        : 'The time is not fixed yet'}
                                </p>
                            </div>
                            <span>
                                <Tag tone={item.label.tone || 'ok'}>
                                    {item.label.text}
                                </Tag>
                                {item.due && (
                                    <button
                                        type="button"
                                        className={`${festStyles.link} ${festStyles.light}`}
                                        disabled={busy}
                                        onClick={() =>
                                            onRun({ run: 'event', event: item })
                                        }
                                    >
                                        Pay now
                                    </button>
                                )}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

const dayPartOf = (value) =>
    new Date(value).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
    })

const plural = (count) => `${count} ${count === 1 ? 'event' : 'events'}`

/** Five rows of the schedule: what is on now, or what matters most to this person on another day. */
export function ShortSchedule({ days, now, ownIds, provisional, offTicket }) {
    const [picked, setPicked] = useState(null)
    const day =
        days.find((entry) => entry.number === picked) ||
        days.find((entry) => isToday(entry, now)) ||
        days[0]
    const today = isToday(day, now)
    const isOwn = (slot) => ownIds.has(slot.id)
    const rows = pickFew(day, now, isOwn)
    const running = day.slots.filter(
        (slot) => stateOf(slot, day, now) === 'now'
    ).length

    const line = () => {
        if (day.count === 0) return 'The times for this day are not out yet.'
        if (today && rows.length === 0) return 'Everything is over for today.'
        if (today)
            return `${plural(running)} ${
                running === 1 ? 'is' : 'are'
            } on right now.`
        return `${plural(day.count)} on day ${day.number}.`
    }

    return (
        <section
            className={styles.brief}
            aria-labelledby="schedule-title"
            data-rise
        >
            <div>
                <h2 id="schedule-title" className={festStyles.title}>
                    {today ? 'On at the fest now' : 'Fest schedule'}
                </h2>
                <p>{line()}</p>
                {provisional && <p>These times are not final yet.</p>}
                <div
                    className={styles.tabs}
                    role="group"
                    aria-label="Choose a day"
                >
                    {days.map((entry) => (
                        <button
                            key={entry.number}
                            type="button"
                            aria-pressed={entry === day}
                            onClick={() => setPicked(entry.number)}
                        >
                            <b>Day {entry.number}</b>
                            {dayPart(entry, { day: 'numeric', month: 'short' })}
                        </button>
                    ))}
                </div>
                {offTicket(day) && <p>Your ticket is not for this day.</p>}
                <Link
                    className={festStyles.button}
                    href={`/schedule?day=${day.number}`}
                >
                    Open the full schedule
                </Link>
            </div>
            <ol className={styles.rows}>
                {rows.map((slot) => {
                    const state = stateOf(slot, day, now)
                    const starts =
                        typeof slot.begin === 'number' && slot.begin > DAY_START
                    const ends =
                        typeof slot.finish === 'number' && slot.finish < DAY_END
                    return (
                        <li
                            key={slot.id}
                            className={state === 'over' ? styles.over : ''}
                        >
                            <p>
                                <b>{starts ? clock(slot.begin) : 'Open'}</b>
                                {ends ? `to ${clock(slot.finish)}` : ''}
                            </p>
                            <div>
                                <h3>{slot.title}</h3>
                                <p>
                                    {slot.venues.join(', ') ||
                                        'Place not fixed yet'}
                                </p>
                            </div>
                            <span>
                                {state === 'now' && (
                                    <Tag tone="live">On now</Tag>
                                )}
                                {isOwn(slot) && <Tag tone="own">Yours</Tag>}
                            </span>
                        </li>
                    )
                })}
            </ol>
        </section>
    )
}
