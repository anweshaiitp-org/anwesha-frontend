import { forwardRef, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { AlertCircle } from 'lucide-react'
import { useUiTheme } from './theme'

const messageOf = (field) => {
    const { validity } = field
    if (validity.customError) return field.validationMessage
    if (validity.valueMissing) {
        if (field.type === 'radio') return 'Choose one of these.'
        return field.tagName === 'SELECT'
            ? 'Choose an option.'
            : 'Please fill in this field.'
    }
    if (validity.typeMismatch && field.type === 'email')
        return 'Enter a valid email address.'
    if (validity.patternMismatch && field.dataset.message)
        return field.dataset.message
    return field.validationMessage || 'Please check this field.'
}

/** A `<form>` that shows what is missing in the page's own style instead of the browser's grey bubble. */
const Form = forwardRef(function Form(
    { onSubmit, children, theme, ...rest },
    ref
) {
    const uiTheme = useUiTheme(theme)
    const anchor = useRef(null)
    const [message, setMessage] = useState('')

    const submit = (event) => {
        const wrong = Array.from(event.currentTarget.elements).find(
            (field) => field.willValidate && !field.validity.valid
        )
        if (!wrong) {
            setMessage('')
            onSubmit?.(event)
            return
        }
        event.preventDefault()
        // Dropdowns and radios keep their value in a hidden field; the visible part is the button beside it
        const hidden = wrong.getAttribute('aria-hidden') === 'true'
        anchor.current =
            (hidden && wrong.parentElement.querySelector('button')) || wrong
        anchor.current.focus()
        // Not under the menu at the top of the page
        if (anchor.current.getBoundingClientRect().top < 110)
            anchor.current.scrollIntoView({ block: 'center' })
        setMessage(messageOf(wrong))
    }

    return (
        <form
            {...rest}
            ref={ref}
            noValidate
            onSubmit={submit}
            onChange={() => setMessage('')}
        >
            {children}
            <Popover.Root
                open={Boolean(message)}
                onOpenChange={(open) => !open && setMessage('')}
            >
                <Popover.Anchor virtualRef={anchor} />
                <Popover.Portal>
                    <Popover.Content
                        data-ui={uiTheme}
                        role="alert"
                        align="start"
                        sideOffset={8}
                        collisionPadding={12}
                        onOpenAutoFocus={(event) => event.preventDefault()}
                        onCloseAutoFocus={(event) => event.preventDefault()}
                        className="ui-popover ui-message"
                    >
                        <AlertCircle
                            size={18}
                            aria-hidden="true"
                            className="shrink-0"
                        />
                        {message}
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        </form>
    )
})

export default Form
