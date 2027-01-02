import { api, documentTypeOf, hasValidStoredToken, uploadToSignedUrl } from './api'

const STORAGE_KEY = 'anwesha_guest_booking'
const TOKEN_DAYS = 7

/** The last booking made without logging in: { orderId, token, savedAt }. Its token opens only that booking. */
const readBooking = () => {
    if (typeof window === 'undefined') return null
    try {
        const booking = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
        if (!booking?.token || Date.now() - booking.savedAt > TOKEN_DAYS * 24 * 60 * 60 * 1000) return null
        return booking
    } catch {
        return null
    }
}

const saveBooking = (orderId, token) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ orderId, token, savedAt: Date.now() }))
    } catch {
        // Without storage the payment still works, only the status page cannot follow the booking
    }
}

export const guestTokenFor = (orderId) => {
    const booking = readBooking()
    return booking?.orderId === orderId ? booking.token : undefined
}

/** For pages that know only the payment. Someone who is logged in uses their own account. */
export const guestPayerToken = () => (hasValidStoredToken() ? undefined : readBooking()?.token)

const DOCUMENTS = { aadhar: 'Aadhaar card', college_id: 'college ID' }

const uploadDocument = async (docType, file, uploaded) => {
    if (uploaded.has(file)) return null
    const contentType = documentTypeOf(file)
    const link = await api.get('/fest/guest/upload-url', { auth: false, query: { doc_type: docType, contentType } })
    if (!link.ok) return link
    if (!(await uploadToSignedUrl(link.data.upload_url, file, contentType))) {
        return { ok: false, message: `We could not upload your ${DOCUMENTS[docType]}. Please try again.` }
    }
    uploaded.set(file, link.data.file_key)
    return null
}

const ENDED = ['CANCELLED', 'EXPIRED', 'REFUND_REQUIRED']

/**
 * Books one person without an account. The server refuses an email that already has a pass, and after the payment it
 * adds the pass to the account with this email, or makes one and emails the login details.
 * `attempt` is kept between tries: { uploaded: Map, requestId, sent }. The same details use the same request id, so a
 * second try never makes a second booking.
 */
export async function bookAsGuest({ person, aadharFile, collegeIdFile, passTier, accommodation }, attempt) {
    const failures = await Promise.all([
        uploadDocument('aadhar', aadharFile, attempt.uploaded),
        uploadDocument('college_id', collegeIdFile, attempt.uploaded),
    ])
    const failed = failures.find(Boolean)
    if (failed) return failed

    const body = {
        buyer: { full_name: person.full_name, email_id: person.email_id, phone_number: person.phone_number },
        people: [
            {
                ...person,
                aadhar_file_key: attempt.uploaded.get(aadharFile),
                college_id_file_key: attempt.uploaded.get(collegeIdFile),
                pass_tier: passTier,
                accommodation,
            },
        ],
    }
    const sent = JSON.stringify(body)
    if (attempt.sent !== sent) Object.assign(attempt, { sent, requestId: crypto.randomUUID() })

    const send = () => api.post('/fest/guest/checkout', { request_id: attempt.requestId, ...body }, { auth: false })
    let result = await send()
    if (result.ok && ENDED.includes(result.data.order.status)) {
        // This request id belongs to a booking that is over
        attempt.requestId = crypto.randomUUID()
        result = await send()
    }
    if (result.ok) saveBooking(result.data.order.order_id, result.data.guest_token)
    // The server did not accept a stored file, so the next try uploads both again
    else if (String(result.code).startsWith('DOCUMENT_')) attempt.uploaded.clear()
    return result
}
