import { GENDER_OPTIONS, PASS_TIERS, normalizeGender } from './fest'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+?\d{10,15}$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const AADHAR_PATTERN = /^\d{12}$/

export const EMPTY_PERSON = {
    full_name: '',
    email_id: '',
    phone_number: '',
    gender: '',
    dob: '',
    college_name: '',
    college_id_number: '',
    aadhar_number: '',
}

export const cleanEmail = (value) => String(value || '').trim().toLowerCase()
export const cleanPhone = (value) => String(value || '').trim().replace(/[\s-]/g, '')
export const cleanAadhar = (value) => String(value || '').replace(/\s+/g, '')

export const isValidEmail = (value) => EMAIL_PATTERN.test(cleanEmail(value))

const isRealDate = (value) => {
    if (!DATE_PATTERN.test(value)) return false
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export const normalizeDob = (value) => {
    const raw = String(value || '').trim()
    if (!raw) return ''
    if (DATE_PATTERN.test(raw)) return raw
    const match = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
    if (match) return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
    return raw
}

export const normalizePassTier = (value) => {
    const raw = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_')
    if (PASS_TIERS.includes(raw)) return raw
    if (['1', '1_DAY', '1DAY', 'ONE', 'DAY_3'].includes(raw)) return 'ONE_DAY'
    if (['2', '2_DAY', '2DAY', 'TWO', 'DAY_2_3'].includes(raw)) return 'TWO_DAY'
    if (['3', '3_DAY', '3DAY', 'THREE', 'ALL', 'ALL_DAYS', 'FULL'].includes(raw)) return 'THREE_DAY'
    return ''
}

export const normalizeVariant = (value) => {
    const raw = String(value || '').trim().toUpperCase()
    if (!raw || ['NONE', 'NO', 'NA', 'N/A', '-'].includes(raw)) return ''
    if (raw.startsWith('BASIC') || raw === 'SHARED' || raw === 'HALL') return 'BASIC'
    if (raw.startsWith('PRO') || raw === 'ROOM') return 'PRO'
    return raw
}

export function validatePerson(values) {
    const errors = {}
    if (String(values.full_name || '').trim().length < 2) errors.full_name = 'Enter the full name.'
    if (!isValidEmail(values.email_id)) errors.email_id = 'Enter a valid email address.'
    if (!PHONE_PATTERN.test(cleanPhone(values.phone_number))) errors.phone_number = 'Enter a 10 to 15 digit phone number.'
    if (!GENDER_OPTIONS.some((option) => option.value === values.gender)) errors.gender = 'Choose a gender.'
    const dob = normalizeDob(values.dob)
    if (!isRealDate(dob)) errors.dob = 'Enter the date of birth.'
    else if (new Date(`${dob}T00:00:00Z`).getTime() > Date.now()) errors.dob = 'Date of birth cannot be in the future.'
    if (!String(values.college_name || '').trim()) errors.college_name = 'Enter the college name.'
    if (!String(values.college_id_number || '').trim()) errors.college_id_number = 'Enter the college ID or roll number.'
    const aadhar = cleanAadhar(values.aadhar_number)
    if (aadhar && !AADHAR_PATTERN.test(aadhar)) errors.aadhar_number = 'Aadhaar number must be 12 digits.'
    return errors
}

export const personPayload = (values) => {
    const payload = {
        full_name: String(values.full_name || '').trim(),
        email_id: cleanEmail(values.email_id),
        phone_number: cleanPhone(values.phone_number),
        gender: values.gender,
        dob: normalizeDob(values.dob),
        college_name: String(values.college_name || '').trim(),
        college_id_number: String(values.college_id_number || '').trim(),
    }
    const aadhar = cleanAadhar(values.aadhar_number)
    if (aadhar) payload.aadhar_number = aadhar
    return payload
}

export const personFromProfile = (profile = {}, fallbackCollege = '') => ({
    ...EMPTY_PERSON,
    full_name: profile.full_name || '',
    email_id: profile.email_id || '',
    phone_number: profile.phone_number || '',
    gender: normalizeGender(profile.gender),
    dob: normalizeDob(profile.dob || ''),
    college_name: profile.collage_name || profile.college_name || fallbackCollege || '',
    college_id_number: profile.college_id_number || '',
    aadhar_number: profile.aadhar_number || '',
})
