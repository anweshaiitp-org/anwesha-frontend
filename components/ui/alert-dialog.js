import { useCallback, useState } from 'react'
import * as RadixAlert from '@radix-ui/react-alert-dialog'
import { useUiTheme } from './theme'

/**
 * shadcn/ui alert dialog, in place of the browser's confirm box:
 * `const [confirm, confirmDialog] = useConfirm()`, then `if (!(await confirm({ title, text, action, cancel }))) return`.
 */
export function useConfirm(theme) {
    const uiTheme = useUiTheme(theme)
    const [question, setQuestion] = useState(null)
    const [open, setOpen] = useState(false)

    const confirm = useCallback(
        (next) =>
            new Promise((resolve) => {
                setQuestion({ ...next, resolve })
                setOpen(true)
            }),
        []
    )

    const answer = (yes) => {
        setOpen(false)
        question?.resolve(yes)
    }

    const dialog = (
        <RadixAlert.Root
            open={open}
            onOpenChange={(next) => !next && answer(false)}
        >
            <RadixAlert.Portal>
                <RadixAlert.Overlay className="ui-overlay" />
                <RadixAlert.Content data-ui={uiTheme} className="ui-alert">
                    <RadixAlert.Title className="ui-alert-title">
                        {question?.title}
                    </RadixAlert.Title>
                    <RadixAlert.Description className="ui-alert-text">
                        {question?.text}
                    </RadixAlert.Description>
                    <div className="ui-alert-foot">
                        <RadixAlert.Cancel className="ui-button">
                            {question?.cancel || 'Cancel'}
                        </RadixAlert.Cancel>
                        <button
                            type="button"
                            onClick={() => answer(true)}
                            className="ui-button ui-button-danger"
                        >
                            {question?.action}
                        </button>
                    </div>
                </RadixAlert.Content>
            </RadixAlert.Portal>
        </RadixAlert.Root>
    )
    return [confirm, dialog]
}
