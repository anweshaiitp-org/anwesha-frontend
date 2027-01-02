import * as RadixRadio from '@radix-ui/react-radio-group'
import { useUiTheme } from './theme'

export const RadioGroup = RadixRadio.Root

/** shadcn/ui radio button, inside a RadioGroup. */
export function RadioGroupItem({ className = '', theme, ...rest }) {
    const uiTheme = useUiTheme(theme)
    return (
        <RadixRadio.Item
            {...rest}
            data-ui={uiTheme}
            className={`ui-radio ${className}`}
        >
            <RadixRadio.Indicator className="ui-dot" />
        </RadixRadio.Item>
    )
}
