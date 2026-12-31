import { useState } from 'react'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

const resolveAuthHeaders = (getAuthHeaders) => {
    const fromContext = getAuthHeaders ? getAuthHeaders() : {}
    if (fromContext?.Authorization) return fromContext
    if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('anwesha_token')
        if (stored) return { Authorization: `Bearer ${stored}` }
    }
    return {}
}

/** Asks the server for this student's personal document link and opens the form. */
export default function useIdSubmission(getAuthHeaders, onStatusSync) {
    const router = useRouter()
    const [opening, setOpening] = useState(false)

    const openSubmission = async () => {
        if (opening) return
        setOpening(true)
        try {
            const headers = resolveAuthHeaders(getAuthHeaders)
            if (!headers.Authorization) {
                toast.error('Please sign in again to submit your documents.')
                await router.push('/userLogin?callbackUrl=/profile')
                return
            }

            const res = await fetch(`${host}/users/id-card/link`, { headers })
            const data = await res.json().catch(() => ({}))

            if (res.status === 401) {
                toast.error('Your session expired. Please sign in again.')
                await router.push('/userLogin?callbackUrl=/profile')
                return
            }
            if (!res.ok || !data.success) {
                throw new Error(data.message || 'Could not open the submission page.')
            }
            if (!data.can_submit || !data.link) {
                if (onStatusSync) await onStatusSync()
                const status = String(data.id_card_status || '').toUpperCase()
                if (status === 'VERIFIED') {
                    toast.success('Your ID documents are already verified.')
                } else if (status === 'UPLOADED') {
                    toast.info('Your documents have already been uploaded and are under review.')
                } else {
                    toast.info(data.message || 'Document submission is not required right now.')
                }
                return
            }
            await router.push(data.link)
        } catch (err) {
            toast.error(err.message || 'Could not open the submission page. Please try again.')
        } finally {
            setOpening(false)
        }
    }

    return { opening, openSubmission }
}
