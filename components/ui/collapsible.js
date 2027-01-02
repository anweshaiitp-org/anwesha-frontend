import * as RadixCollapsible from '@radix-ui/react-collapsible'
import { ChevronDown } from 'lucide-react'

/** shadcn/ui fold-out section, in place of `<details>`. */
export default function Collapsible({
    title,
    children,
    className,
    triggerClassName = '',
    arrow = true,
}) {
    return (
        <RadixCollapsible.Root className={className}>
            <RadixCollapsible.Trigger className={`ui-fold ${triggerClassName}`}>
                {title}
                {arrow && (
                    <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className="ui-chevron"
                    />
                )}
            </RadixCollapsible.Trigger>
            <RadixCollapsible.Content>{children}</RadixCollapsible.Content>
        </RadixCollapsible.Root>
    )
}
