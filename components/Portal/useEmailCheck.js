import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { cleanEmail, isValidEmail } from '../../lib/person'

const IDLE = { status: 'idle', message: '' }

export default function useEmailCheck({ formId, email, excludeMemberId, skip, localConflict }) {
    const [state, setState] = useState(IDLE)

    useEffect(() => {
        const value = cleanEmail(email)
        if (skip || !value || !formId) {
            setState(IDLE)
            return undefined
        }
        if (localConflict) {
            setState({ status: 'unavailable', message: localConflict })
            return undefined
        }

        setState({ status: 'checking', message: '' })
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            if (!isValidEmail(value)) {
                setState({ status: 'invalid', message: 'Enter a valid email address.' })
                return
            }
            const result = await api.get(`/portal/${encodeURIComponent(formId)}/check-email`, {
                query: { email: value, exclude_member_id: excludeMemberId },
                signal: controller.signal,
            })
            if (result.aborted) return
            if (!result.ok) {
                setState({ status: 'error', message: 'Could not check this email right now. It will be checked when you save.' })
                return
            }
            setState(
                result.data.available
                    ? { status: 'available', message: 'Email is available.' }
                    : { status: 'unavailable', message: result.data.message || 'This email cannot be added.' }
            )
        }, 400)

        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [formId, email, excludeMemberId, skip, localConflict])

    return state
}

export const blocksSubmit = (state) => ['checking', 'invalid', 'unavailable'].includes(state.status)
