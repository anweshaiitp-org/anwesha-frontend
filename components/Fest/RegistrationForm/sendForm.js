import { api, documentTypeOf, uploadToSignedUrl } from '../../../lib/api'
import { festErrorMessage } from '../../../lib/fest'
import { payloadOf } from './rules'

const DOCUMENT_NAMES = { aadhar: 'Aadhaar card', college_id: 'college ID' }
const ENDPOINT = { event: 'submit', leader: 'leader', member: 'members', group: 'members' }

const formPath = (type, formId) => `${type === 'event' ? '' : '/fest'}/forms/${encodeURIComponent(formId)}`

/** Puts one document in storage. Answers { key } or { error }. */
async function upload(type, formId, docType, file) {
    const contentType = documentTypeOf(file)
    const link = await api.get(`${formPath(type, formId)}/${type === 'event' ? 'upload-url' : 'member-upload-url'}`, {
        auth: false,
        query: { doc_type: docType, contentType },
    })
    if (!link.ok) return { error: { code: link.code, message: festErrorMessage(link) } }
    const url = link.data.upload_url || link.data.uploadUrl
    if (await uploadToSignedUrl(url, file, contentType)) return { key: link.data.file_key || link.data.fileKey }
    return { error: { message: `We could not upload your ${DOCUMENT_NAMES[docType]}. Please try again.` } }
}

const requestBody = (type, values) => {
    const person = payloadOf(values)
    if (type === 'event') {
        const { full_name: name, email_id: email, phone_number: phone, ...rest } = person
        return { name, email, phone, ...rest }
    }
    // The server adds the pass and the bed of a leader by itself
    if (type === 'leader') return person
    return { ...person, pass_tier: 'THREE_DAY', accommodation: type === 'member' || values.stay === 'yes' }
}

const errorText = (result) =>
    result.code === 'LEADER_EMAIL_MISMATCH'
        ? 'This link is kept for another email. Use the email the Anwesha team has for you.'
        : festErrorMessage(result)

/**
 * Uploads the documents at the same time, then sends the form. Answers { result } or { error: { code, message } }.
 * `uploaded` remembers the stored files (file to key), so a second try does not upload them again.
 */
export async function sendForm(type, formId, values, uploaded, onProgress) {
    const documents = [['aadhar', values.aadhar_file], ['college_id', values.college_id_file]].filter(([, file]) => file)
    const waiting = documents.filter(([, file]) => !uploaded.has(file))
    if (waiting.length > 0) onProgress(waiting.length === 1 ? `Uploading your ${DOCUMENT_NAMES[waiting[0][0]]}` : 'Uploading your documents')
    const answers = await Promise.all(
        waiting.map(async ([docType, file]) => {
            const { key, error } = await upload(type, formId, docType, file)
            if (key) uploaded.set(file, key)
            return error
        })
    )
    const uploadError = answers.find(Boolean)
    if (uploadError) return { error: uploadError }

    onProgress('Saving your details')
    const keys = Object.fromEntries(documents.map(([docType, file]) => [`${docType}_file_key`, uploaded.get(file)]))
    const result = await api.post(`${formPath(type, formId)}/${ENDPOINT[type]}`, { ...requestBody(type, values), ...keys }, { auth: false })
    if (result.ok) return { result: result.data }
    // The server did not accept a stored file, so the next try uploads both again
    if (String(result.code).startsWith('DOCUMENT_')) documents.forEach(([, file]) => uploaded.delete(file))
    return { error: { code: result.code, message: errorText(result) } }
}
