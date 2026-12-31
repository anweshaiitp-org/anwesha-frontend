import { useCallback, useContext, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import { api } from '../../lib/api'
import DocumentsModal from './DocumentsModal'

const accountRoutes = (document) => ({
    uploadUrl: `/fest/${document}/upload-url`,
    send: (body) => api.post(`/fest/${document}`, body),
})

/** Some events need the documents before registration. This asks for them, then registers again. */
export default function useAadharRetry() {
    const user = useContext(AuthContext)?.state?.user
    const [asking, setAsking] = useState(false)
    const resolverRef = useRef(null)

    const settle = useCallback((uploaded) => {
        const resolve = resolverRef.current
        resolverRef.current = null
        setAsking(false)
        resolve?.(uploaded)
    }, [])

    const waitForUpload = useCallback(
        () =>
            new Promise((resolve) => {
                resolverRef.current = resolve
                setAsking(true)
            }),
        []
    )

    const run = useCallback(
        async (attempt) => {
            const first = await attempt()
            if (!first?.aadharRequired) return first
            const uploaded = await waitForUpload()
            if (!uploaded) return null
            toast.success('Documents uploaded. Completing your registration…')
            const second = await attempt()
            if (second?.aadharRequired) {
                toast.error('We could not confirm your documents yet. Please try again in a moment.')
                return null
            }
            return second
        },
        [waitForUpload]
    )

    const modal = (
        <DocumentsModal
            open={asking}
            title="Upload your documents"
            description="This event needs your Aadhaar card and college ID before you can register."
            hasCollegeId={Boolean(user?.college_id_card || user?.identity_card)}
            routes={accountRoutes}
            onClose={() => settle(false)}
            onSaved={() => settle(true)}
        />
    )

    return { run, modal }
}
