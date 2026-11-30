import { useCallback, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import AadharUploadModal from './AadharUploadModal'

export default function useAadharRetry() {
    const [request, setRequest] = useState(null)
    const resolverRef = useRef(null)

    const settle = useCallback((uploaded) => {
        const resolve = resolverRef.current
        resolverRef.current = null
        setRequest(null)
        resolve?.(uploaded)
    }, [])

    const waitForUpload = useCallback(
        (message) =>
            new Promise((resolve) => {
                resolverRef.current = resolve
                setRequest({ message })
            }),
        []
    )

    const run = useCallback(
        async (attempt) => {
            const first = await attempt()
            if (!first?.aadharRequired) return first
            const uploaded = await waitForUpload(first.message)
            if (!uploaded) return null
            toast.success('Aadhaar uploaded. Completing your registration…')
            const second = await attempt()
            if (second?.aadharRequired) {
                toast.error('We could not confirm your Aadhaar yet. Please try again in a moment.')
                return null
            }
            return second
        },
        [waitForUpload]
    )

    const modal = (
        <AadharUploadModal
            open={Boolean(request)}
            description={request?.message || 'This event needs your Aadhaar card before you can register.'}
            onClose={() => settle(false)}
            onUploaded={() => settle(true)}
        />
    )

    return { run, modal }
}
