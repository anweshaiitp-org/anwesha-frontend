export const PASS_TIERS = ['ONE_DAY', 'TWO_DAY', 'THREE_DAY']

export const PASS_COPY = {
    ONE_DAY: {
        name: '1-Day Pass',
        summary: 'Day 3 only, the main pronite night',
        blurb: 'Perfect if you are coming for the headline pronite on the final day.',
    },
    TWO_DAY: {
        name: '2-Day Pass',
        summary: 'Day 2 and Day 3',
        blurb: 'Catch the second day of events plus the main pronite on Day 3.',
    },
    THREE_DAY: {
        name: '3-Day Pass',
        summary: 'All three days',
        blurb: 'The full Anwesha experience, from the opening day to the main pronite.',
    },
}

export const STAY_COPY = {
    BASIC: {
        name: 'Basic stay',
        summary: 'Shared common hall, separate for men and women',
    },
    PRO: {
        name: 'Pro stay',
        summary: 'Two-bed room',
    },
}

export const GENDER_OPTIONS = [
    { value: 'MALE', label: 'Male' },
    { value: 'FEMALE', label: 'Female' },
    { value: 'OTHER', label: 'Other' },
    { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
]

export const BED_GENDERS = ['MALE', 'FEMALE']

export const isBedGender = (gender) => BED_GENDERS.includes(gender)

export const normalizeGender = (value) => {
    const raw = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_')
    if (['M', 'MALE', 'MAN', 'BOY'].includes(raw)) return 'MALE'
    if (['F', 'FEMALE', 'WOMAN', 'GIRL'].includes(raw)) return 'FEMALE'
    if (['O', 'OTHER', 'OTHERS'].includes(raw)) return 'OTHER'
    if (['PREFER_NOT_TO_SAY', 'NA', 'N/A', 'NOT_SAY'].includes(raw)) return 'PREFER_NOT_TO_SAY'
    return ''
}

export const genderLabel = (value) =>
    GENDER_OPTIONS.find((option) => option.value === normalizeGender(value))?.label || value || 'Not specified'

export const bedGenderNoun = (gender) => (gender === 'FEMALE' ? 'women' : 'men')

export const ORDER_STATUS = {
    PENDING_PAYMENT: { label: 'Awaiting payment', tone: 'warning' },
    PAY_LATER: { label: 'Pay later', tone: 'info' },
    PAID: { label: 'Paid', tone: 'success' },
    EXPIRED: { label: 'Expired', tone: 'muted' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
    REFUND_REQUIRED: { label: 'Refund in progress', tone: 'danger' },
}

export const ENTITLEMENT_STATUS = {
    ACTIVE: { label: 'Active', tone: 'success' },
    PAYMENT_DUE: { label: 'Payment due', tone: 'warning' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
    REVOKED: { label: 'Revoked', tone: 'danger' },
}

export const MEMBER_STATUS = {
    DRAFT: { label: 'Draft', tone: 'neutral' },
    PENDING: { label: 'Checkout pending', tone: 'warning' },
    REGISTERED: { label: 'Registered', tone: 'success' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
}

export const FORM_TYPE_LABEL = {
    GROUP: 'Group registration',
    CONTINGENT: 'Contingent registration',
}

const IST = { timeZone: 'Asia/Kolkata' }

const toDate = (value) => {
    if (!value) return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
}

export const formatINR = (value) => {
    const amount = Number(value || 0)
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export const formatDate = (value) => {
    const date = toDate(value)
    if (!date) return ''
    return date.toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'short', year: 'numeric' })
}

export const formatDateTime = (value) => {
    const date = toDate(value)
    if (!date) return ''
    return `${date.toLocaleString('en-IN', { ...IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} IST`
}

export const formatTime = (value) => {
    const date = toDate(value)
    if (!date) return ''
    return date.toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', minute: '2-digit' })
}

export const timeLeft = (deadline, now) => {
    const date = toDate(deadline)
    if (!date) return null
    const ms = date.getTime() - now
    if (ms <= 0) return null
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
    return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export const dayLabel = (day, days = []) => {
    const match = days.find((entry) => Number(entry.day) === Number(day))
    return match?.label ? `Day ${day} · ${match.label}` : `Day ${day}`
}

export const describeDays = (validDays = []) => {
    const sorted = [...validDays].map(Number).sort((a, b) => a - b)
    if (sorted.length === 0) return ''
    if (sorted.length === 1) return `Day ${sorted[0]} only`
    if (sorted.length === 3) return 'All 3 days'
    return sorted.map((day) => `Day ${day}`).join(' + ')
}

export const passName = (tier, fallback) => PASS_COPY[tier]?.name || fallback || tier
export const stayName = (variant, fallback) => STAY_COPY[variant]?.name || fallback || variant

export const describeRoomsFull = (details) => {
    if (!Array.isArray(details) || details.length === 0) return 'Not enough beds are available for this booking.'
    return details
        .map((entry) => {
            const left = Number(entry.available || 0)
            const who = bedGenderNoun(entry.gender)
            const leftCopy = left > 0 ? `only ${left} left` : 'fully booked'
            return `${stayName(entry.variant)} for ${who} is ${leftCopy} (${entry.requested} requested)`
        })
        .join('. ')
        .concat('.')
}

const CODE_MESSAGES = {
    PASSES_CLOSED: 'Fest passes are not on sale right now. Please check back soon.',
    ACCOMMODATION_CLOSED: 'Accommodation booking is closed right now.',
    PASS_EXISTS: 'You already have a fest pass.',
    ACCOMMODATION_EXISTS: 'You already have accommodation booked.',
    ACCOMMODATION_NEEDS_PASS: 'A stay can only be booked together with a fest pass. Choose a pass as well.',
    GENDER_REQUIRED: 'To book a bed, set your gender to Male or Female in your profile.',
    AADHAR_REQUIRED: 'Please upload your Aadhaar card to continue.',
    CHECKOUT_IN_PROGRESS: 'You already have a checkout in progress. Complete or cancel it below, or wait for it to expire.',
    ROOMS_BUSY: 'Beds are being booked right now. Please try again in a moment.',
    ORDER_EXPIRED: 'This checkout has expired. Please start the checkout again.',
    MEMBERS_CHANGED: 'Some selected members were already checked out. The list has been refreshed.',
    BATCH_TOO_LARGE: 'Too many people in one checkout. Select at most 60 members at a time.',
    FORM_CLOSED: 'This registration is closed.',
    LEADER_EXISTS: 'A leader is already registered for this link. Please log in with the leader account.',
    PARENT_EVENT: 'This event has sub-events. Choose one of the sub-events to register.',
    NETWORK_ERROR: 'Network error. Check your connection and try again.',
}

const SERVER_FIRST = new Set([
    'AADHAR_REQUIRED',
    'PASS_EXISTS',
    'MEMBERS_CHANGED',
    'NOT_LEADER',
    'LEADER_EMAIL_MISMATCH',
    'INVALID_DETAILS',
    'INVALID_MEMBER',
    'DUPLICATE_MEMBER',
    'CAPACITY_REACHED',
    'TEAM_CONFLICT',
    'MEMBERS_NOT_REGISTERED',
])

export const festErrorMessage = (result, fallback = 'Something went wrong. Please try again.') => {
    if (!result) return fallback
    if (result.code === 'ROOMS_FULL') return describeRoomsFull(result.details)
    if (result.code && result.code.startsWith('COUPON_')) return result.message || 'This coupon cannot be used.'
    if (result.code && SERVER_FIRST.has(result.code) && result.message) return result.message
    if (result.code && CODE_MESSAGES[result.code]) return CODE_MESSAGES[result.code]
    return result.message || fallback
}

export const isOpenOrder = (order) => order?.status === 'PENDING_PAYMENT' || order?.status === 'PAY_LATER'
