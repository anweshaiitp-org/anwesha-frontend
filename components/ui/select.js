import { Children, isValidElement, useMemo, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Check, ChevronDown } from 'lucide-react'
import { useUiTheme } from './theme'

/** Set on the element itself, because the page's own styles for fields would win over a class. */
const HIDDEN_FIELD = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    minHeight: 0,
    margin: 0,
    padding: 0,
    border: 0,
    boxShadow: 'none',
    transform: 'none',
    opacity: 0,
    pointerEvents: 'none',
}

/** Changes the hidden field as if a person had, so the page gets the usual change event. */
const changeNative = (select, value) => {
    Object.getOwnPropertyDescriptor(
        HTMLSelectElement.prototype,
        'value'
    ).set.call(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
}

const textOf = (node) => {
    if (Array.isArray(node)) return node.map(textOf).join('')
    return typeof node === 'string' || typeof node === 'number'
        ? String(node)
        : ''
}

const readOptions = (children) =>
    Children.toArray(children).flatMap((child) => {
        if (!isValidElement(child)) return []
        if (child.type !== 'option') return readOptions(child.props.children)
        const text = textOf(child.props.children).replace(/\s+/g, ' ').trim()
        return [
            {
                value: String(child.props.value ?? text),
                text,
                disabled: Boolean(child.props.disabled),
            },
        ]
    })

/**
 * shadcn/ui dropdown, used like a normal `<select>` with `<option>`s and the same change event.
 * `className` is the page's own field style. `arrow={false}` is for fields whose style already draws one.
 */
export default function Select({
    id,
    name,
    value,
    onChange,
    children,
    className = '',
    wrapClassName = '',
    arrow = true,
    disabled,
    required,
    theme,
    ...rest
}) {
    const uiTheme = useUiTheme(theme)
    const options = useMemo(() => readOptions(children), [children])
    const native = useRef(null)
    const list = useRef(null)
    const typed = useRef({ text: '', at: 0 })
    const [open, setOpen] = useState(false)
    const [marked, setMarked] = useState('')

    const current = String(value ?? '')
    const chosen = options.find((option) => option.value === current)

    const change = (next) => {
        if (next)
            setMarked(
                `o${Math.max(
                    0,
                    options.findIndex((option) => option.value === current)
                )}`
            )
        setOpen(next)
    }

    const pick = (option) => {
        setOpen(false)
        if (option.value !== current && native.current)
            changeNative(native.current, option.value)
    }

    /** Typing goes to the option that begins so, as in a normal dropdown. */
    const jump = (event) => {
        if (event.key === 'Tab') {
            event.preventDefault()
            setOpen(false)
            return
        }
        if (event.key === ' ') {
            event.preventDefault()
            const option = options[Number(marked.slice(1))]
            if (option && !option.disabled) pick(option)
            return
        }
        if (
            event.key.length !== 1 ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
        )
            return
        const now = event.timeStamp
        typed.current = {
            text:
                (now - typed.current.at < 700 ? typed.current.text : '') +
                event.key.toLowerCase(),
            at: now,
        }
        const found = options.findIndex(
            (option) =>
                !option.disabled &&
                option.text.toLowerCase().startsWith(typed.current.text)
        )
        if (found >= 0) setMarked(`o${found}`)
    }

    return (
        <span className={`relative block w-full ${wrapClassName}`}>
            <Popover.Root open={open} onOpenChange={change}>
                <Popover.Trigger asChild>
                    <button
                        {...rest}
                        id={id}
                        type="button"
                        role="combobox"
                        aria-haspopup="listbox"
                        aria-required={required || undefined}
                        disabled={disabled}
                        data-ui={uiTheme}
                        className={`${className} ui-trigger`}
                        onKeyDown={(event) => {
                            if (
                                open ||
                                (event.key !== 'ArrowDown' &&
                                    event.key !== 'ArrowUp')
                            )
                                return
                            event.preventDefault()
                            change(true)
                        }}
                    >
                        <span className="min-w-0 flex-1 truncate">
                            {chosen?.text || '\u00a0'}
                        </span>
                        {arrow && (
                            <ChevronDown
                                size={18}
                                aria-hidden="true"
                                className="ui-chevron"
                            />
                        )}
                    </button>
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content
                        data-ui={uiTheme}
                        align="start"
                        sideOffset={6}
                        collisionPadding={8}
                        aria-label={rest['aria-label'] || 'Choose'}
                        onOpenAutoFocus={(event) => {
                            event.preventDefault()
                            list.current?.focus({ preventScroll: true })
                        }}
                        className="ui-popover ui-select"
                    >
                        <Command
                            ref={list}
                            shouldFilter={false}
                            vimBindings={false}
                            loop
                            value={marked}
                            onValueChange={setMarked}
                            onKeyDown={jump}
                            label={rest['aria-label'] || 'Options'}
                            className="outline-none"
                        >
                            <Command.List className="ui-list">
                                {options.map((option, index) => {
                                    const on = option.value === current
                                    return (
                                        <Command.Item
                                            key={`${index}-${option.value}`}
                                            value={`o${index}`}
                                            disabled={option.disabled}
                                            data-chosen={on || undefined}
                                            onSelect={() => pick(option)}
                                            className="ui-item"
                                        >
                                            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                                                {option.text}
                                            </span>
                                            {on && (
                                                <Check
                                                    size={16}
                                                    aria-hidden="true"
                                                    className="shrink-0"
                                                />
                                            )}
                                            {on && (
                                                <span className="sr-only">
                                                    chosen
                                                </span>
                                            )}
                                        </Command.Item>
                                    )
                                })}
                            </Command.List>
                        </Command>
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
            {/* Holds the value for the form around it */}
            <select
                ref={native}
                tabIndex={-1}
                aria-hidden="true"
                name={name}
                value={value ?? ''}
                onChange={onChange}
                disabled={disabled}
                required={required}
                style={HIDDEN_FIELD}
            >
                {children}
            </select>
        </span>
    )
}
