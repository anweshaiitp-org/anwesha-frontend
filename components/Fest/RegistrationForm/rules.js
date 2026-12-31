import { isBedGender, normalizeGender } from '../../../lib/fest'
import { cleanAadhar, normalizeDob, personPayload, validatePerson } from '../../../lib/person'

const MAX_FILE_BYTES = 5 * 1024 * 1024

export const STEP_NAMES = { you: 'You', college: 'College and ID', pass: 'Pass and stay', check: 'Check' }

const FIELDS = {
    you: ['full_name', 'email_id', 'phone_number', 'dob', 'gender'],
    college: ['college_name', 'college_id_number', 'aadhar_number', 'aadhar_file', 'college_id_file'],
    pass: ['stay'],
    check: [],
}

const DOCUMENT_FIELDS = ['aadhar_number', 'aadhar_file', 'college_id_file']

export const isContingent = (type) => type === 'leader' || type === 'member'
export const stepsOf = (type) => (type === 'event' ? ['you', 'college', 'check'] : ['you', 'college', 'pass', 'check'])

const PDF = { extensions: ['pdf'], accept: '.pdf,application/pdf', note: 'PDF without a password, up to 5 MB', wrong: 'Choose a PDF file.' }
const IMAGE = { extensions: ['png', 'jpg', 'jpeg'], accept: '.png,.jpg,.jpeg,image/png,image/jpeg', note: 'PNG or JPG, up to 5 MB', wrong: 'Choose a PNG or JPG picture.' }
const PDF_OR_IMAGE = {
    extensions: [...PDF.extensions, ...IMAGE.extensions],
    accept: `${PDF.accept},${IMAGE.accept}`,
    note: 'PDF, PNG or JPG, up to 5 MB',
    wrong: 'Choose a PDF, PNG or JPG file.',
}

/** Which files the server takes. An event form takes the college ID only as a picture. */
export const fileRule = (field, type) => {
    if (field === 'aadhar_file') return PDF
    return type === 'event' ? IMAGE : PDF_OR_IMAGE
}

export const fileProblem = (file, rule) => {
    if (!rule.extensions.includes(file.name.split('.').pop().toLowerCase())) return rule.wrong
    if (file.size > MAX_FILE_BYTES) return 'This file is over 5 MB. Choose a smaller one.'
    if (file.size === 0) return 'This file is empty. Choose another one.'
    return ''
}

const spacedDate = (digits) => [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join(' / ')

/** Keeps a field readable while someone types: 1234 1234 1234 and 12 / 04 / 2005. */
export const tidy = (field, value) => {
    if (field === 'aadhar_number') return value.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ')
    if (field === 'phone_number') return value.replace(/[^\d+ ]/g, '')
    if (field === 'dob') {
        // Browsers fill in a saved birthday as 2005-04-12
        const saved = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
        return spacedDate(saved ? `${saved[3]}${saved[2]}${saved[1]}` : value.replace(/\D/g, ''))
    }
    return value
}

export const emptyValues = (form) => ({
    full_name: '',
    email_id: '',
    phone_number: '',
    dob: '',
    gender: '',
    college_name: form.target_college || '',
    college_id_number: '',
    aadhar_number: '',
    aadhar_file: null,
    college_id_file: null,
    stay: '',
})

/** Fills in what a signed-in person already told us, without touching what they typed here. */
export const withProfile = (values, user) => {
    const dob = String(user.dob || '').slice(0, 10)
    const aadhaar = cleanAadhar(user.aadhar_id_number)
    const known = {
        full_name: user.full_name,
        email_id: user.email_id,
        phone_number: user.phone_number,
        dob: dob && dob !== '2000-01-01' ? tidy('dob', dob) : '',
        gender: normalizeGender(user.gender),
        college_name: user.college_name || user.collage_name,
        college_id_number: user.college_id_number,
        aadhar_number: /^\d{12}$/.test(aadhaar) ? tidy('aadhar_number', aadhaar) : '',
    }
    const next = { ...values }
    Object.entries(known).forEach(([field, value]) => {
        if (!next[field] && value) next[field] = String(value)
    })
    return next
}

const plain = (values) => ({ ...values, dob: normalizeDob(values.dob.replace(/\s/g, '')) })

export const payloadOf = (values) => personPayload(plain(values))

const MESSAGES = {
    full_name: 'Enter your name as on your college ID.',
    email_id: 'Enter an email like name@example.com.',
    phone_number: 'Enter all 10 digits.',
    dob: 'Enter day, month and year, like 12 / 04 / 2005.',
    gender: 'Choose one.',
    college_name: 'Enter your college name.',
    college_id_number: 'Enter the number on your college ID.',
    aadhar_number: 'Enter all 12 digits.',
    aadhar_file: 'Add your Aadhaar card as a PDF.',
    college_id_file: 'Add your college ID card.',
    stay: 'Tell us if you need a bed.',
}

/** Every mistake in the form as { field: message }. `asksStay` is true when the person can choose a bed. */
export const findProblems = (values, { type, asksStay }) => {
    const wrong = new Set(Object.keys(validatePerson(plain(values))))
    if (isContingent(type) && !isBedGender(values.gender)) wrong.add('gender')
    DOCUMENT_FIELDS.filter((field) => !values[field]).forEach((field) => wrong.add(field))
    if (asksStay && !values.stay) wrong.add('stay')
    return Object.fromEntries([...wrong].map((field) => [field, MESSAGES[field]]))
}

export const problemsIn = (step, problems) =>
    Object.fromEntries(FIELDS[step].filter((field) => problems[field]).map((field) => [field, problems[field]]))

/** How much of one part is filled in, from 0 to 1. */
export const progressOf = (step, problems, { asksStay }) => {
    const fields = FIELDS[step].filter((field) => field !== 'stay' || asksStay)
    if (fields.length === 0) return 1
    return fields.filter((field) => !problems[field]).length / fields.length
}

export const stepOfField = (field) => Object.keys(FIELDS).find((step) => FIELDS[step].includes(field))

const FIELD_OF_CODE = {
    DUPLICATE_MEMBER: 'email_id',
    PASS_EXISTS: 'email_id',
    ALREADY_REGISTERED: 'email_id',
    LEADER_EMAIL_MISMATCH: 'email_id',
    AADHAAR_INVALID: 'aadhar_number',
    AADHAAR_USED: 'aadhar_number',
    DUPLICATE_AADHAAR: 'aadhar_number',
    AADHAR_REQUIRED: 'aadhar_number',
    COLLEGE_ID_REQUIRED: 'college_id_file',
    ROOMS_FULL: 'stay',
    ACCOMMODATION_CLOSED: 'stay',
}

/** The field that an error of the server is about, when it is about one. */
export const fieldOfError = (code) => FIELD_OF_CODE[code]
