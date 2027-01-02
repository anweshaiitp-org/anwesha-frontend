import * as RadixCheckbox from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import { useUiTheme } from './theme'

/** shadcn/ui checkbox. `onChange` gets true or false. */
export default function Checkbox({
    checked,
    onChange,
    className = '',
    theme,
    ...rest
}) {
    const uiTheme = useUiTheme(theme)
    return (
        <RadixCheckbox.Root
            {...rest}
            checked={checked}
            onCheckedChange={(next) => onChange(next === true)}
            data-ui={uiTheme}
            className={`ui-check ${className}`}
        >
            <RadixCheckbox.Indicator className="grid place-items-center">
                <Check size={12} strokeWidth={4} aria-hidden="true" />
            </RadixCheckbox.Indicator>
        </RadixCheckbox.Root>
    )
}
