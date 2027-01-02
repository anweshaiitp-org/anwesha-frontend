import UiCheckbox from '../ui/checkbox'
import UiDatePicker from '../ui/date-picker'
import UiSelect from '../ui/select'
import { cx, describedBy, inputClass } from './ui'

// Apart from ui.js, so that pages without a form do not download them

export function Select({ id, invalid, hint, error, className, children, ...props }) {
    return (
        <UiSelect
            id={id}
            className={inputClass(invalid || Boolean(error), className)}
            aria-invalid={invalid || Boolean(error) || undefined}
            aria-describedby={describedBy(id, hint, error)}
            {...props}
        >
            {children}
        </UiSelect>
    )
}

export function DateInput({ id, invalid, hint, error, className, ...props }) {
    return (
        <UiDatePicker
            id={id}
            className={inputClass(invalid || Boolean(error), className)}
            aria-invalid={invalid || Boolean(error) || undefined}
            aria-describedby={describedBy(id, hint, error)}
            {...props}
        />
    )
}

export function Checkbox({ id, checked, onChange, label, description, disabled }) {
    return (
        <label htmlFor={id} className={cx('flex items-start gap-3', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
            <UiCheckbox id={id} checked={checked} onChange={onChange} disabled={disabled} className="mt-0.5" />
            <span className="min-w-0">
                <span className="block text-sm text-[#f3ecf7]">{label}</span>
                {description && <span className="block text-xs text-[#9c8aa8]">{description}</span>}
            </span>
        </label>
    )
}
