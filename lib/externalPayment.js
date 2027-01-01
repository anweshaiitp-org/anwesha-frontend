import { api } from './api'
import { guestPayerToken } from './guestBooking'
import { MY_WORKSHOPS_PATH, WORKSHOPS_PATH } from './workshops'

export const EXTERNAL_PROVIDER = 'EXTERNAL_LINK'
export const UNDER_VERIFICATION_CODE = 'PAYMENT_UNDER_VERIFICATION'
export const SUPPORT_EMAIL = 'dev.anweshaiitp@gmail.com'
export const NOTE_LIMIT = 300
export const PROOF_MAX_BYTES = 5 * 1024 * 1024
export const VERIFICATION_POLL_MS = 30000

const RAZORPAY_ID_PATTERN = /^pay_[A-Za-z0-9]{10,24}$/
const PROOF_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const PROOF_TYPE_BY_EXTENSION = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }
const LAPSED_BOOKING_STATUSES = ['EXPIRED', 'CANCELLED']

export const externalPaymentPath = (paymentId) => `/pay/${encodeURIComponent(paymentId)}`

const REVIEWABLE_ORDER_STATUSES = ['PENDING_PAYMENT', 'PAY_LATER']

export const isUnderReview = (order) => REVIEWABLE_ORDER_STATUSES.includes(order?.status) && Boolean(order.payment_review_id)

export const underReviewPaymentId = (result) =>
    result?.code === UNDER_VERIFICATION_CODE ? result.details?.payment_id || result.data?.details?.payment_id || result.data?.payment_id || null : null

const paymentPath = (paymentId, suffix = '') => `/payment/external/${encodeURIComponent(paymentId)}${suffix}`

export const fetchExternalPayment = (paymentId, options) => api.get(paymentPath(paymentId), { token: guestPayerToken(), ...options })

export const requestProofUpload = (paymentId, contentType) => api.post(paymentPath(paymentId, '/proof-upload-url'), { content_type: contentType }, { token: guestPayerToken() })

export const submitPaymentProof = (paymentId, payload) => api.post(paymentPath(paymentId, '/proof'), payload, { token: guestPayerToken() })

export const paymentStage = (payment) => {
    if (!payment) return ''
    if (payment.payment_status === 'PAID') return 'paid'
    if (payment.payment_status !== 'PENDING') return 'closed'
    if (payment.verification_status === 'SUBMITTED') return 'submitted'
    if (payment.verification_status === 'REJECTED') return 'rejected'
    return 'awaiting'
}

export const holdUntil = (booking) => (booking?.status === 'PENDING_PAYMENT' && booking.hold_expires_at ? booking.hold_expires_at : null)

export const isBookingLapsed = (booking, now) => {
    if (!booking) return false
    if (LAPSED_BOOKING_STATUSES.includes(booking.status)) return true
    const until = holdUntil(booking)
    return Boolean(until) && Date.parse(until) <= now
}

export const amountText = (amount) => String(Number(amount || 0))

export const normalizeRazorpayId = (value) => String(value || '').trim().replace(/^pay_/i, 'pay_')

export const razorpayIdError = (value) => {
    if (!value) return 'Enter the Razorpay payment ID from your receipt.'
    if (!RAZORPAY_ID_PATTERN.test(value)) return 'Enter the payment ID exactly as shown on your receipt. It starts with pay_ followed by letters and numbers.'
    return ''
}

export const proofContentType = (file) => {
    const declared = String(file?.type || '').toLowerCase()
    if (declared === 'image/jpg') return 'image/jpeg'
    if (PROOF_TYPES.includes(declared)) return declared
    const extension = String(file?.name || '').split('.').pop().toLowerCase()
    return PROOF_TYPE_BY_EXTENSION[extension] || ''
}

export const formatFileSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

const PROOF_ERROR_FIELDS = {
    PAYMENT_ID_REQUIRED: 'razorpayId',
    INVALID_PAYMENT_ID: 'razorpayId',
    PAYMENT_ID_USED: 'razorpayId',
    INVALID_PROOF: 'screenshot',
    TEXT_TOO_LONG: 'note',
}

const PROOF_ERROR_MESSAGES = {
    PAYMENT_ID_REQUIRED: 'Enter the Razorpay payment ID from your receipt.',
    INVALID_PAYMENT_ID: 'Enter the payment ID exactly as shown on your receipt. It starts with pay_.',
    PAYMENT_ID_USED: 'This Razorpay payment ID has already been used for another payment. Check the ID on your receipt.',
    INVALID_PROOF: 'The screenshot could not be attached. Choose a PNG, JPG or WebP image and try again.',
    TEXT_TOO_LONG: `Keep the note within ${NOTE_LIMIT} characters.`,
    ALREADY_CONFIRMED: 'This payment is already confirmed.',
    PAYMENT_CLOSED: 'This payment is no longer open.',
}

export const STALE_PROOF_CODES = ['ALREADY_CONFIRMED', 'PAYMENT_CLOSED', 'PAYMENT_NOT_FOUND']

export const describeProofError = (result) => {
    const message = result?.message || PROOF_ERROR_MESSAGES[result?.code] || 'We could not submit your payment details. Please try again.'
    return { field: PROOF_ERROR_FIELDS[result?.code] || null, message }
}

const isEventPayment = (payment) => ['SOLO_EVENT', 'TEAM_EVENT'].includes(payment?.domain) || payment?.category === 'EVENT'

export const successLink = (payment) => {
    if (payment?.category === 'WORKSHOP') return { href: MY_WORKSHOPS_PATH, label: 'Go to My Workshops' }
    if (isEventPayment(payment)) return { href: '/profile', label: 'View my events' }
    if (payment?.category === 'FEST_PASS') return { href: '/profile', label: 'View my pass' }
    if (payment?.category === 'ACCOMMODATION') return { href: '/profile', label: 'View my stay' }
    return { href: '/profile', label: 'Go to my profile' }
}

export const restartLink = (payment) => {
    if (payment?.category === 'WORKSHOP') return { href: WORKSHOPS_PATH, label: 'Back to workshops' }
    if (payment?.category === 'FEST_PASS') return { href: '/anweshapass#passes', label: 'Back to passes' }
    if (isEventPayment(payment) || payment?.category === 'SPECIAL_EVENT') return { href: '/events', label: 'Browse events' }
    return { href: '/profile', label: 'Go to my profile' }
}
