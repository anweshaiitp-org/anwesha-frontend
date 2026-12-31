import { useCallback, useEffect, useRef, useState } from 'react'
import { validateDocument } from '../../lib/documentValidation'

/**
 * Runs `validateDocument` for one file field. `check(file)` resolves to true or false, or to null when a newer
 * choice (or `reset`) has replaced it. `blocked` is true while a file is being checked and after one is refused.
 */
export default function useDocumentCheck() {
    const [checking, setChecking] = useState(false)
    const [error, setError] = useState('')
    const latest = useRef(0)

    useEffect(
        () => () => {
            latest.current += 1
        },
        []
    )

    const reset = useCallback(() => {
        latest.current += 1
        setChecking(false)
        setError('')
    }, [])

    const check = useCallback(async (file) => {
        const run = (latest.current += 1)
        setError('')
        setChecking(true)
        const result = await validateDocument(file)
        if (run !== latest.current) return null
        setChecking(false)
        setError(result.ok ? '' : result.message)
        return result.ok
    }, [])

    return { checking, error, blocked: checking || Boolean(error), check, reset }
}
