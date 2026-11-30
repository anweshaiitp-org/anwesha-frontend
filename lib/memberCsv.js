import { isBedGender, normalizeGender } from './fest'
import { cleanEmail, normalizeDob, normalizePassTier, normalizeVariant, personPayload, validatePerson } from './person'

export const CSV_COLUMNS = [
    'full_name',
    'email_id',
    'phone_number',
    'gender',
    'dob',
    'college_name',
    'college_id_number',
    'aadhar_number',
    'pass_tier',
    'accommodation_variant',
]

export const REQUIRED_COLUMNS = ['full_name', 'email_id', 'phone_number', 'gender', 'dob', 'college_id_number', 'pass_tier']

const ALIASES = {
    name: 'full_name',
    'full name': 'full_name',
    'student name': 'full_name',
    email: 'email_id',
    'email id': 'email_id',
    'email address': 'email_id',
    phone: 'phone_number',
    mobile: 'phone_number',
    'mobile number': 'phone_number',
    'phone number': 'phone_number',
    'contact number': 'phone_number',
    sex: 'gender',
    'date of birth': 'dob',
    birthday: 'dob',
    college: 'college_name',
    'college name': 'college_name',
    institute: 'college_name',
    'college id': 'college_id_number',
    'college id number': 'college_id_number',
    'roll number': 'college_id_number',
    'roll no': 'college_id_number',
    roll: 'college_id_number',
    aadhaar: 'aadhar_number',
    aadhar: 'aadhar_number',
    'aadhaar number': 'aadhar_number',
    'aadhar number': 'aadhar_number',
    pass: 'pass_tier',
    'pass tier': 'pass_tier',
    'pass type': 'pass_tier',
    tier: 'pass_tier',
    accommodation: 'accommodation_variant',
    'accommodation variant': 'accommodation_variant',
    stay: 'accommodation_variant',
}

const headerKey = (value) => {
    const key = String(value || '').replace(/^﻿/, '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
    const direct = key.replace(/ /g, '_')
    if (CSV_COLUMNS.includes(direct)) return direct
    return ALIASES[key] || null
}

export function parseCsv(text) {
    const rows = []
    let row = []
    let cell = ''
    let quoted = false
    const input = String(text || '').replace(/^﻿/, '')

    for (let index = 0; index < input.length; index += 1) {
        const char = input[index]
        if (quoted) {
            if (char === '"' && input[index + 1] === '"') {
                cell += '"'
                index += 1
            } else if (char === '"') {
                quoted = false
            } else {
                cell += char
            }
            continue
        }
        if (char === '"') quoted = true
        else if (char === ',') {
            row.push(cell)
            cell = ''
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && input[index + 1] === '\n') index += 1
            row.push(cell)
            rows.push(row)
            row = []
            cell = ''
        } else cell += char
    }
    if (cell !== '' || row.length) {
        row.push(cell)
        rows.push(row)
    }
    return rows.filter((entry) => entry.some((value) => String(value).trim() !== ''))
}

const escapeCell = (value) => {
    const text = String(value ?? '')
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const buildCsv = (rows) => rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')

export const templateCsv = () => `${buildCsv([CSV_COLUMNS])}\r\n`

export function readMembersCsv(text, { defaultCollege = '' } = {}) {
    const rows = parseCsv(text)
    if (rows.length === 0) return { error: 'The file is empty.', entries: [] }

    const mapping = rows[0].map(headerKey)
    const missing = REQUIRED_COLUMNS.filter((column) => !mapping.includes(column))
    if (missing.length) {
        return { error: `Missing column${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}. Download the template to see the expected format.`, entries: [] }
    }

    const entries = rows.slice(1).map((cells, index) => {
        const raw = {}
        mapping.forEach((column, position) => {
            if (column) raw[column] = String(cells[position] ?? '').trim()
        })
        return {
            rowNumber: index + 2,
            values: {
                full_name: raw.full_name || '',
                email_id: cleanEmail(raw.email_id),
                phone_number: raw.phone_number || '',
                gender: normalizeGender(raw.gender),
                dob: normalizeDob(raw.dob),
                college_name: raw.college_name || defaultCollege,
                college_id_number: raw.college_id_number || '',
                aadhar_number: raw.aadhar_number || '',
                pass_tier: normalizePassTier(raw.pass_tier),
                accommodation_variant: normalizeVariant(raw.accommodation_variant),
                rawPass: raw.pass_tier || '',
                rawStay: raw.accommodation_variant || '',
            },
            errors: [],
        }
    })

    return { error: '', entries }
}

export function validateEntries(entries, { allowedTiers = [], stayAllowed = false, variants = [], existingEmails = new Set() }) {
    const seen = new Map()
    entries.forEach((entry) => {
        const email = entry.values.email_id
        if (email) seen.set(email, (seen.get(email) || 0) + 1)
    })

    return entries.map((entry) => {
        const { values } = entry
        const errors = Object.values(validatePerson(values))
        if (!values.pass_tier) errors.push(values.rawPass ? `Unknown pass "${values.rawPass}".` : 'Pass tier is missing.')
        else if (allowedTiers.length && !allowedTiers.includes(values.pass_tier)) errors.push('This pass is not available for this registration.')
        if (values.accommodation_variant) {
            if (!stayAllowed) errors.push('Accommodation is not available for this registration.')
            else if (!variants.includes(values.accommodation_variant)) errors.push(`Unknown accommodation "${values.rawStay}".`)
            else if (!isBedGender(values.gender)) errors.push('A bed needs gender Male or Female.')
        }
        if (values.email_id && seen.get(values.email_id) > 1) errors.push('This email appears more than once in the file.')
        if (values.email_id && existingEmails.has(values.email_id)) errors.push('Already added to this registration.')
        return { ...entry, errors }
    })
}

export const entryPayload = (entry) => {
    const payload = { ...personPayload(entry.values), pass_tier: entry.values.pass_tier }
    if (entry.values.accommodation_variant) payload.accommodation_variant = entry.values.accommodation_variant
    return payload
}

export const chunk = (items, size) => {
    const batches = []
    for (let index = 0; index < items.length; index += size) batches.push(items.slice(index, index + size))
    return batches
}
