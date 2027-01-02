export const PASS_TIERS = ['THREE_DAY']

export const FEST_DAY_NUMBERS = [1, 2, 3]

// Used only until the fest days are set in the admin panel; the catalog dates always win
export const FALLBACK_FEST_DATES = { 1: '2027-02-07T10:00:00+05:30', 2: '2027-02-08T10:00:00+05:30', 3: '2027-02-09T10:00:00+05:30' }

export const PASS_VALID_DAYS = {
    ONE_DAY: [3],
    TWO_DAY: [2, 3],
    THREE_DAY: [1, 2, 3],
}

export const STAY_VARIANTS = ['ACCOMMODATION']

export const STAY_DISCLAIMER = 'Stays can be booked only with an event registration or fest registration.'

// Who can send a request on the passes page. A contingent is a college delegation, a group is friends who come together
export const TEAM_SIZE = {
    CONTINGENT: { min: 15, max: 1000 },
    GROUP: { min: 5, max: 1000 },
}

export const LOW_BEDS_THRESHOLD = 20

export const PASS_COPY = {
    ONE_DAY: {
        name: '1-Day Pass',
        summary: 'Day 3 only',
        blurb: 'Perfect if you can make it for the final day of the fest.',
    },
    TWO_DAY: {
        name: '2-Day Pass',
        summary: 'Day 2 and Day 3',
        blurb: 'Catch the last two days of Anwesha, Day 2 and Day 3.',
    },
    THREE_DAY: {
        name: '3-Day Pass',
        summary: 'All three days',
        blurb: 'The full Anwesha experience, from the opening day to the closing night.',
    },
}

export const STAY_COPY = {
    ACCOMMODATION: {
        name: 'Accommodation',
        summary: 'A bed on campus, separate for men and women',
        detail: 'on campus',
    },
    BASIC: {
        name: 'Basic stay',
        summary: 'Shared common hall, separate for men and women',
        detail: 'shared hall',
    },
    PRO: {
        name: 'Pro stay',
        summary: 'Two-bed room',
        detail: 'two-bed room',
    },
}

export const stayDescription = (variant, fallback) => {
    const copy = STAY_COPY[variant]
    if (!copy) return `${fallback || variant || 'Accommodation'} (all 3 days)`
    return `${copy.name} (${copy.detail}, all 3 days)`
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
    PAYMENT_DUE: { label: 'Pay later', tone: 'warning' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
    REVOKED: { label: 'Revoked', tone: 'danger' },
}

export const MEMBER_STATUS = {
    DRAFT: { label: 'Draft', tone: 'neutral' },
    PENDING: { label: 'Checkout pending', tone: 'warning' },
    REGISTERED: { label: 'Registered', tone: 'success' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
}

export const PAY_LATER_NOTE =
    'Pay later (contingent): your pass works at the gate on its valid days; your college settles the payment with the fest team.'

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

export const formatDayDate = (value) => {
    const date = toDate(value)
    if (!date) return ''
    return date.toLocaleDateString('en-IN', { ...IST, weekday: 'short', day: 'numeric', month: 'short' })
}

const istParts = (value) => {
    const date = toDate(value)
    if (!date) return null
    const parts = new Intl.DateTimeFormat('en-IN', { ...IST, day: 'numeric', month: 'short', year: 'numeric' }).formatToParts(date)
    const pick = (type) => parts.find((part) => part.type === type)?.value || ''
    return { day: pick('day'), month: pick('month'), year: pick('year') }
}

export const formatDateRange = (start, end) => {
    const first = istParts(start)
    const last = istParts(end || start)
    if (!first || !last) return ''
    if (first.year !== last.year) return `${first.day} ${first.month} ${first.year} – ${last.day} ${last.month} ${last.year}`
    if (first.month !== last.month) return `${first.day} ${first.month} – ${last.day} ${last.month} ${last.year}`
    if (first.day === last.day) return `${first.day} ${first.month} ${first.year}`
    return `${first.day}–${last.day} ${first.month} ${last.year}`
}

export const istDateKey = (value = Date.now()) => new Date(value).toLocaleDateString('en-CA', IST)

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
            return `${stayName(entry.variant, 'Accommodation')} for ${who} is ${leftCopy} (${entry.requested} requested)`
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
    COLLEGE_ID_REQUIRED: 'Please upload your college ID to continue.',
    AADHAR_REQUIRED: 'Please upload your Aadhaar card to continue.',
    CHECKOUT_IN_PROGRESS: 'You already have a checkout in progress. Pay it from your profile, or wait for it to expire.',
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
    'COLLEGE_ID_REQUIRED',
    'PASS_EXISTS',
    'MEMBERS_CHANGED',
    'NOT_LEADER',
    'LEADER_EMAIL_MISMATCH',
    'INVALID_DETAILS',
    'INVALID_MEMBER',
    'DUPLICATE_MEMBER',
    'CAPACITY_REACHED',
    'TICKET_CHANGED',
    'TEAM_CONFLICT',
    'MEMBERS_NOT_REGISTERED',
    'INVALID_REQUEST',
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
