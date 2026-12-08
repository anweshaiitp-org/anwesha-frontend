import { api } from './api'
import { formatDateRange, formatINR } from './fest'

export const WORKSHOP_MODES = ['ONLINE', 'OFFLINE']
export const DEFAULT_SELECTION_LIMIT = 2
export const WORKSHOPS_PATH = '/workshops'
export const MY_WORKSHOPS_PATH = '/profile#my-workshops'

export const MEETING_PENDING_NOTE = 'The meeting link will be activated by the admin.'
export const ONLINE_REGISTRATION_NOTE = `${MEETING_PENDING_NOTE} You'll find the Join button on your profile under My Workshops.`

export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Postgraduate', 'Other']

export const MODE_COPY = {
    ONLINE: { label: 'Online', hint: 'Join live from anywhere' },
    OFFLINE: { label: 'Offline', hint: 'In person on campus' },
}

export const REGISTRATION_STATUS = {
    CONFIRMED: { label: 'Confirmed', tone: 'success' },
    PENDING: { label: 'Pending', tone: 'warning' },
    CANCELLED: { label: 'Cancelled', tone: 'muted' },
}

export const modeLabel = (mode) => MODE_COPY[mode]?.label || mode || ''

export const offeredModes = (workshop) => {
    const modes = Array.isArray(workshop?.modes) ? workshop.modes : []
    return WORKSHOP_MODES.filter((mode) => modes.includes(mode))
}

export const feeFor = (workshop, mode) => {
    const fee = Number(workshop?.fees?.[mode])
    return Number.isFinite(fee) && fee > 0 ? fee : 0
}

export const feeLabel = (amount) => (Number(amount) > 0 ? formatINR(amount) : 'Free')

export const resolveMode = (workshop, mode) => {
    const modes = offeredModes(workshop)
    if (modes.includes(mode)) return mode
    return modes.length === 1 ? modes[0] : ''
}

export const lowestFee = (workshops = []) => {
    const fees = workshops.flatMap((workshop) => offeredModes(workshop).map((mode) => feeFor(workshop, mode)))
    return fees.length ? Math.min(...fees) : null
}

export const workshopDates = (workshop) => formatDateRange(workshop?.start_date, workshop?.end_date)

export const isRegistrationActive = (registration) => registration?.status !== 'CANCELLED'

export const safeExternalUrl = (value) => {
    const url = String(value || '').trim()
    return /^https?:\/\//i.test(url) ? url : null
}

export const safePosterUrl = (value) => {
    const url = String(value || '').trim()
    if (/^https?:\/\//i.test(url)) return url
    return url.startsWith('/') && !url.startsWith('//') ? url : null
}

export const joinTitles = (titles = []) => {
    const list = titles.filter(Boolean)
    if (list.length <= 1) return list[0] || ''
    return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

export const isWorkshopOrder = (order) => order?.channel === 'WORKSHOP'

const MODE_SUFFIX = /\s+·\s+(Online|Offline)$/i

export const orderWorkshopTitles = (order) => {
    const items = (order?.items || []).filter((item) => item.kind === 'WORKSHOP')
    return [...new Set(items.map((item) => String(item.title || item.label || '').replace(MODE_SUFFIX, '').trim()).filter(Boolean))]
}

export const orderHasOnline = (order) => (order?.items || []).some((item) => item.workshop_mode === 'ONLINE')

export const normalizeWorkshopCatalog = (data) => {
    const workshops = Array.isArray(data?.workshops) ? data.workshops.filter((workshop) => workshop && workshop.workshop_id) : []
    const limit = Number(data?.selection_limit)
    return {
        workshops,
        selectionLimit: Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_SELECTION_LIMIT,
    }
}

export const normalizeRegistrations = (data) =>
    Array.isArray(data?.registrations) ? data.registrations.filter((registration) => registration && registration.workshop_id) : []

export const normalizeWorkshopOrders = (data) => (Array.isArray(data?.orders) ? data.orders.filter(isWorkshopOrder) : [])

export const fetchWorkshops = (options) => api.get('/fest/workshops', { auth: false, ...options })

export const fetchMyWorkshops = (options) => api.get('/fest/workshops/mine', options)

export const checkoutWorkshops = (payload) => api.post('/fest/workshops/checkout', payload)

export const EMPTY_DETAILS = {
    full_name: '',
    phone_number: '',
    whatsapp_number: '',
    same_whatsapp: true,
    college_name: '',
    course: '',
    year_of_study: '',
}

export const DETAIL_FIELDS = ['full_name', 'phone_number', 'whatsapp_number', 'college_name', 'course', 'year_of_study']

const PHONE_CHARACTERS = /^\+?[\d\s()-]+$/
const PHONE_DIGITS = /^\d{10,15}$/

export const phoneDigits = (value) => String(value || '').replace(/\D/g, '')

export const isValidPhone = (value) => {
    const raw = String(value || '').trim()
    return PHONE_CHARACTERS.test(raw) && PHONE_DIGITS.test(phoneDigits(raw))
}

export function validateDetails(values) {
    const errors = {}
    if (values.full_name.trim().length < 2) errors.full_name = 'Enter your full name.'
    if (!isValidPhone(values.phone_number)) errors.phone_number = 'Enter a calling number with 10 to 15 digits.'
    if (!values.same_whatsapp && !isValidPhone(values.whatsapp_number)) errors.whatsapp_number = 'Enter a WhatsApp number with 10 to 15 digits.'
    if (values.college_name.trim().length < 2) errors.college_name = 'Enter your college or university.'
    if (values.course.trim().length < 2) errors.course = 'Enter the course or degree you are pursuing.'
    if (!YEAR_OPTIONS.includes(values.year_of_study)) errors.year_of_study = 'Choose your year of college.'
    return errors
}

export const registrationPayload = (selections, values) => {
    const phone = phoneDigits(values.phone_number)
    return {
        selections: selections.map(({ workshop_id: workshopId, mode }) => ({ workshop_id: workshopId, mode })),
        full_name: values.full_name.trim(),
        phone_number: phone,
        whatsapp_number: values.same_whatsapp ? phone : phoneDigits(values.whatsapp_number),
        college_name: values.college_name.trim(),
        course: values.course.trim(),
        year_of_study: values.year_of_study,
    }
}

export const encodeSelections = (selections = []) =>
    selections.map(({ workshop_id: workshopId, mode }) => (mode ? `${workshopId}:${mode}` : workshopId)).join(',')

export const decodeSelections = (value) => {
    const raw = Array.isArray(value) ? value[0] : value
    if (typeof raw !== 'string' || !raw) return []
    const seen = new Set()
    return raw
        .split(',')
        .map((part) => {
            const [workshopId = '', mode = ''] = part.split(':')
            return { workshop_id: workshopId.trim(), mode: WORKSHOP_MODES.includes(mode.trim()) ? mode.trim() : '' }
        })
        .filter((entry) => {
            if (!entry.workshop_id || seen.has(entry.workshop_id)) return false
            seen.add(entry.workshop_id)
            return true
        })
}

export const workshopRetryPath = (order) => {
    const selections = (order?.items || [])
        .filter((item) => item.workshop_id)
        .map((item) => ({ workshop_id: item.workshop_id, mode: WORKSHOP_MODES.includes(item.workshop_mode) ? item.workshop_mode : '' }))
    const encoded = encodeSelections(selections)
    return encoded ? `${WORKSHOPS_PATH}?select=${encodeURIComponent(encoded)}#register` : WORKSHOPS_PATH
}
