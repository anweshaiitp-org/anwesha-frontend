import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { dateOf, isoOf } from '../../lib/dateText'

const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
]
/** Where the years open when no date is chosen: most visitors are students. */
const USUAL_AGE = 20
/** Years shown at once. */
const YEARS = 12

const PARTS = { MonthCaption: () => <></> }
const CLASSES = {
    month_grid: 'ui-days',
    weekday: 'ui-weekday',
    day: 'ui-day',
    outside: 'ui-day-outside',
    today: 'ui-day-today',
    selected: 'ui-day-chosen',
    disabled: 'ui-day-off',
}

const Block = ({ name, chosen, disabled, onClick }) => (
    <button
        type="button"
        aria-pressed={chosen}
        disabled={disabled}
        onClick={onClick}
        className="ui-block"
    >
        {name}
    </button>
)

/** shadcn/ui calendar. The year comes first, because a birthday is many months back. */
export default function Calendar({ value, min, max, onPick }) {
    const date = dateOf(value)
    const first = dateOf(min)
    const last = dateOf(max)
    const [month, setMonth] = useState(
        () => date || new Date(last.getFullYear() - USUAL_AGE, 0, 1)
    )
    const [view, setView] = useState(date ? 'days' : 'years')

    const year = month.getFullYear()
    const firstYear = year - (year % YEARS)
    const views = {
        days: {
            unit: 'month',
            heading: `${MONTHS[month.getMonth()]} ${year}`,
            start: new Date(year, month.getMonth(), 1),
            months: 1,
        },
        months: {
            unit: 'year',
            heading: String(year),
            start: new Date(year, 0, 1),
            months: 12,
        },
        years: {
            unit: 'years',
            heading: `${firstYear} to ${firstYear + YEARS - 1}`,
            start: new Date(firstYear, 0, 1),
            months: 12 * YEARS,
        },
    }
    const { unit, heading, start, months } = views[view]
    const move = (step) =>
        setMonth(new Date(year, month.getMonth() + step * months, 1))

    return (
        <div className="ui-calendar">
            <div className="ui-calendar-head">
                <button
                    type="button"
                    aria-label={`Earlier ${unit}`}
                    disabled={start <= first}
                    onClick={() => move(-1)}
                    className="ui-arrow"
                >
                    <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    aria-label={`${heading}, choose the year`}
                    onClick={() => setView(view === 'days' ? 'years' : 'days')}
                    className="ui-heading"
                >
                    <span aria-live="polite">{heading}</span>
                    <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className={view === 'days' ? '' : 'rotate-180'}
                    />
                </button>
                <button
                    type="button"
                    aria-label={`Later ${unit}`}
                    disabled={
                        new Date(
                            start.getFullYear(),
                            start.getMonth() + months,
                            1
                        ) > last
                    }
                    onClick={() => move(1)}
                    className="ui-arrow"
                >
                    <ChevronRight size={18} aria-hidden="true" />
                </button>
            </div>
            {view === 'days' && (
                <DayPicker
                    mode="single"
                    required
                    autoFocus
                    showOutsideDays
                    fixedWeeks
                    hideNavigation
                    weekStartsOn={0}
                    month={month}
                    onMonthChange={setMonth}
                    selected={date}
                    onSelect={(day) => onPick(isoOf(day))}
                    disabled={[{ before: first }, { after: last }]}
                    components={PARTS}
                    classNames={CLASSES}
                />
            )}
            {view === 'months' && (
                <div className="ui-blocks">
                    {MONTHS.map((name, index) => (
                        <Block
                            key={name}
                            name={name.slice(0, 3)}
                            chosen={
                                Boolean(date) &&
                                year === date.getFullYear() &&
                                index === date.getMonth()
                            }
                            disabled={new Date(year, index, 1) > last}
                            onClick={() => {
                                setMonth(new Date(year, index, 1))
                                setView('days')
                            }}
                        />
                    ))}
                </div>
            )}
            {view === 'years' && (
                <div className="ui-blocks">
                    {Array.from(
                        { length: YEARS },
                        (_, index) => firstYear + index
                    ).map((item) => (
                        <Block
                            key={item}
                            name={item}
                            chosen={item === date?.getFullYear()}
                            disabled={
                                item < first.getFullYear() ||
                                item > last.getFullYear()
                            }
                            onClick={() => {
                                setMonth(new Date(item, month.getMonth(), 1))
                                setView('months')
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
