import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import * as Popover from '@radix-ui/react-popover'
import { CalendarDays } from 'lucide-react'
import { isoOf, isoOfText, textOfIso, tidyDate } from '../../lib/dateText'
import { useUiTheme } from './theme'

// The calendar is only downloaded when somebody is about to open it
const loadCalendar = () => import('./calendar')
const Calendar = dynamic(loadCalendar, {
    ssr: false,
    loading: () => <div className="ui-calendar" aria-busy="true" />,
})

const problemOf = (text, min, max) => {
    if (!text) return ''
    const iso = isoOfText(text)
    if (!iso) return 'Enter day, month and year, like 12 / 04 / 2005.'
    if (max && iso > max) return 'This date is in the future.'
    return iso < min ? 'This date is too early.' : ''
}

/**
 * shadcn/ui date picker: type the date or choose it in the calendar.
 * The value is 2005-04-12, or empty until the date is complete, like the browser's own field.
 */
export default function DatePicker({
    id,
    name,
    value,
    onChange,
    min = '1900-01-01',
    max,
    className = '',
    style,
    disabled,
    theme,
    ...rest
}) {
    const uiTheme = useUiTheme(theme)
    const input = useRef(null)
    const [open, setOpen] = useState(false)
    const [typed, setTyped] = useState('')

    const iso = value || ''
    // What was typed stays only while it still means the value the page holds
    const text = typed && isoOfText(typed) === iso ? typed : textOfIso(iso)
    const problem = problemOf(text, min, max)

    useEffect(() => {
        input.current?.setCustomValidity(problem)
    }, [problem])

    const send = (next) => onChange?.({ target: { id, name, value: next } })

    const type = (event) => {
        const next = tidyDate(event.target.value)
        setTyped(next)
        send(isoOfText(next))
    }

    const pick = (next) => {
        setTyped('')
        send(next)
        setOpen(false)
    }

    return (
        <span className="relative block w-full">
            <input
                autoComplete="bday"
                placeholder="DD / MM / YYYY"
                {...rest}
                ref={input}
                id={id}
                name={name}
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={text}
                onChange={type}
                disabled={disabled}
                className={className}
                style={{ ...style, paddingRight: 46 }}
            />
            <Popover.Root open={open} onOpenChange={setOpen}>
                <Popover.Trigger asChild>
                    <button
                        type="button"
                        aria-label="Choose the date in a calendar"
                        disabled={disabled}
                        data-ui={uiTheme}
                        onPointerEnter={loadCalendar}
                        onFocus={loadCalendar}
                        className="ui-date-button"
                    >
                        <CalendarDays size={18} aria-hidden="true" />
                    </button>
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content
                        data-ui={uiTheme}
                        align="end"
                        sideOffset={10}
                        collisionPadding={8}
                        aria-label="Calendar"
                        className="ui-popover ui-date"
                    >
                        <Calendar
                            value={iso}
                            min={min}
                            max={max || isoOf(new Date())}
                            onPick={pick}
                        />
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        </span>
    )
}
