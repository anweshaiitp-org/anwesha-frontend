import { memo, useMemo } from 'react'
import { MapPin } from 'lucide-react'
import { PARTS, clock, nowIn, planOf, stateOf, timeText } from './times'
import styles from './Schedule.module.css'

const MARKS = { now: 'On now', over: 'Finished' }

function Bar({ bar, state, own, order, onOpen }) {
    const { slot, place, area } = bar
    const mark = state === 'now' ? MARKS.now : own ? 'Yours' : MARKS[state]
    return (
        <li
            className={styles.bar}
            style={{ gridArea: area, '--i': Math.min(order, 14) }}
        >
            <button
                type="button"
                className={styles.slot}
                data-kind={slot.kind}
                data-own={own || undefined}
                data-state={state}
                onClick={() => onOpen(slot)}
            >
                <b>{slot.title}</b>
                <span className={styles.time}>{timeText(slot)}</span>
                <span className={styles.at}>
                    <MapPin size={14} aria-hidden="true" />
                    {place}
                </span>
                {mark && <em>{mark}</em>}
            </button>
        </li>
    )
}

/**
 * The events of one day. A wide screen shows places down and hours across, a phone shows a list.
 * Both come from the same markup, so nothing is drawn twice.
 */
function Planner({ day, slots, now, ownIds, onOpen }) {
    const plan = useMemo(() => planOf(slots), [slots])
    if (!plan) return null
    const at = nowIn(plan, day, now)
    const parts = PARTS.map((part) => ({
        ...part,
        bars: plan.bars.filter(
            ({ slot }) => slot.begin >= part.from && slot.begin < part.to
        ),
    })).filter((part) => part.bars.length)
    let order = 0

    return (
        <div
            className={styles.wide}
            data-still
            tabIndex={0}
            role="group"
            aria-label={`Events of ${day.name}`}
        >
            <div
                className={styles.planner}
                data-now={at !== null || undefined}
                style={{
                    '--hours': plan.hours,
                    '--columns': plan.columns,
                    '--at': at ?? 0,
                }}
            >
                {plan.hourMarks.map((mark) => (
                    <span
                        key={mark.name}
                        className={styles.hour}
                        style={{ gridArea: mark.area }}
                        aria-hidden="true"
                    >
                        {mark.name}
                    </span>
                ))}
                {plan.places.map((place) => (
                    <p
                        key={place.name}
                        className={styles.place}
                        style={{ gridArea: place.area }}
                        aria-hidden="true"
                    >
                        {place.name}
                    </p>
                ))}
                {at !== null && (
                    <div className={styles.nowline} aria-hidden="true">
                        <span>Now, {clock(plan.open + at * plan.hours)}</span>
                    </div>
                )}
                {parts.map((part) => (
                    <div key={part.name} className={styles.part}>
                        <h3>{part.name}</h3>
                        <ul>
                            {part.bars.map((bar) => (
                                <Bar
                                    key={`${bar.slot.id}-${bar.slot.begin}`}
                                    bar={bar}
                                    order={order++}
                                    own={ownIds.has(bar.slot.id)}
                                    state={stateOf(bar.slot, day, now)}
                                    onOpen={onOpen}
                                />
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default memo(Planner)
