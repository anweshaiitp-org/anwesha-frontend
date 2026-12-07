import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { api, uploadToSignedUrl } from '../../lib/api'
import { festErrorMessage, isBedGender } from '../../lib/fest'
import { EMPTY_PERSON, cleanEmail, personPayload, validatePerson } from '../../lib/person'
import FileDropzone from '../Fest/FileDropzone'
import Modal from '../Fest/Modal'
import PersonFields from '../Fest/PersonFields'
import { Alert, Button } from '../Fest/ui'
import PassStayFields, { sortedPasses } from './PassStayFields'
import useEmailCheck, { blocksSubmit } from './useEmailCheck'

const fromMember = (member) => ({
    ...EMPTY_PERSON,
    full_name: member.full_name || '',
    email_id: member.email_id || '',
    phone_number: member.phone_number || '',
    gender: member.gender || '',
    dob: member.dob || '',
    college_name: member.college_name || '',
    college_id_number: member.college_id_number || '',
    aadhar_number: member.aadhar_number || '',
    pass_tier: member.pass_tier || '',
    accommodation_variant: member.accommodation_variant || '',
})

function EmailStatus({ state }) {
    if (state.status === 'idle') return null
    const tone = {
        checking: 'text-[#c3b5cd]',
        available: 'text-emerald-300',
        unavailable: 'text-red-300',
        invalid: 'text-red-300',
        error: 'text-amber-200',
    }[state.status]
    return (
        <p className={`flex items-center gap-1.5 text-xs font-medium ${tone}`} aria-live="polite">
            {state.status === 'checking' && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
            {state.status === 'available' && <CheckCircle2 size={13} aria-hidden="true" />}
            {(state.status === 'unavailable' || state.status === 'invalid') && <XCircle size={13} aria-hidden="true" />}
            {state.status === 'checking' ? 'Checking email…' : state.message}
        </p>
    )
}

export default function MemberFormModal({ open, mode, member, initial, formId, form, catalog, members, onClose, onSaved }) {
    const editing = mode === 'edit'
    const [values, setValues] = useState(EMPTY_PERSON)
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [aadharFile, setAadharFile] = useState(null)
    const [collegeIdFile, setCollegeIdFile] = useState(null)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (!open) return
        const passes = sortedPasses(catalog)
        const base = editing && member ? fromMember(member) : { ...EMPTY_PERSON, college_name: form.target_college || '', pass_tier: '', accommodation_variant: '', ...(initial || {}) }
        if (!base.pass_tier && passes.length === 1) base.pass_tier = passes[0].tier
        setValues(base)
        setAadharFile(null)
        setCollegeIdFile(null)
        setErrors({})
        setFormError('')
    }, [open, editing, member, initial, catalog, form.target_college])

    const originalEmail = editing && member ? cleanEmail(member.email_id) : ''
    const email = cleanEmail(values.email_id)
    const localConflict = useMemo(() => {
        if (!email) return ''
        const clash = members.find(
            (entry) => entry.status !== 'CANCELLED' && cleanEmail(entry.email_id) === email && entry.member_id !== member?.member_id
        )
        return clash ? `Already added as ${clash.full_name}` : ''
    }, [email, members, member])

    const emailState = useEmailCheck({
        formId,
        email: values.email_id,
        excludeMemberId: editing ? member?.member_id : undefined,
        skip: !open || (editing && email === originalEmail),
        localConflict,
    })

    const handleChange = (field, value) => {
        setValues((current) => {
            const next = { ...current, [field]: value }
            if (field === 'gender' && !isBedGender(value)) next.accommodation_variant = ''
            return next
        })
        if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    }

    const uploadDoc = async (docType, file, contentType) => {
        const signed = await api.get(`/portal/${encodeURIComponent(formId)}/upload-url`, {
            query: { doc_type: docType, contentType },
        })
        if (!signed.ok || !signed.data?.upload_url) {
            throw new Error(signed.message || `Could not start ${docType} upload.`)
        }
        const uploaded = await uploadToSignedUrl(signed.data.upload_url, file, contentType)
        if (!uploaded) {
            throw new Error(`Failed to upload ${docType === 'aadhar' ? 'Aadhaar PDF' : 'College ID PNG'}. Please try again.`)
        }
        return signed.data.file_key
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (saving) return
        setFormError('')
        const nextErrors = validatePerson(values)
        if (!values.pass_tier) nextErrors.pass_tier = 'Choose a pass.'
        if (values.accommodation_variant && !isBedGender(values.gender)) {
            nextErrors.accommodation_variant = 'A bed needs gender Male or Female.'
        }
        if (blocksSubmit(emailState)) nextErrors.email_id = emailState.status === 'checking' ? 'Wait for the email check to finish.' : emailState.message
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length) {
            setFormError('Please fix the highlighted fields.')
            return
        }

        const payload = { ...personPayload(values), pass_tier: values.pass_tier }
        setSaving(true)
        try {
            if (aadharFile) {
                payload.aadhar_file_key = await uploadDoc('aadhar', aadharFile, 'application/pdf')
            }
            if (collegeIdFile) {
                payload.college_id_file_key = await uploadDoc('college_id', collegeIdFile, 'image/png')
            }
        } catch (err) {
            setSaving(false)
            setFormError(err.message || 'Document upload failed.')
            return
        }

        let result
        if (editing) {
            result = await api.patch(`/portal/${encodeURIComponent(formId)}/members/${encodeURIComponent(member.member_id)}`, {
                ...payload,
                accommodation_variant: values.accommodation_variant || null,
            })
        } else {
            if (values.accommodation_variant) payload.accommodation_variant = values.accommodation_variant
            result = await api.post(`/portal/${encodeURIComponent(formId)}/members`, { members: [payload] })
        }
        setSaving(false)

        if (!result.ok) {
            if (['DUPLICATE_MEMBER', 'PASS_EXISTS'].includes(result.code)) {
                setErrors((current) => ({ ...current, email_id: festErrorMessage(result) }))
            }
            setFormError(festErrorMessage(result))
            return
        }
        const saved = editing ? result.data.member : result.data.members?.[0]
        onSaved(saved, { created: !editing })
    }

    const formIdAttr = `member-form-${editing ? 'edit' : 'add'}`

    return (
        <Modal
            open={open}
            onClose={saving ? undefined : onClose}
            dismissible={!saving}
            size="lg"
            title={editing ? `Edit ${member?.full_name || 'member'}` : 'Add a member'}
            description={editing ? 'Members can be edited until they are checked out.' : 'Each member gets their own Anwesha account and login email once checked out.'}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form={formIdAttr} loading={saving} loadingLabel="Saving…" disabled={emailState.status === 'checking'}>
                        {editing ? 'Save changes' : 'Add member'}
                    </Button>
                </>
            }
        >
            <form id={formIdAttr} onSubmit={handleSubmit} noValidate className="space-y-6">
                {formError && <Alert tone="danger">{formError}</Alert>}
                <PersonFields
                    idPrefix={formIdAttr}
                    values={values}
                    errors={errors}
                    onChange={handleChange}
                    disabled={saving}
                    emailStatus={errors.email_id ? null : <EmailStatus state={emailState} />}
                    aadharHint={form.require_aadhar ? 'This registration needs an Aadhaar card upload for every member.' : undefined}
                />
                <div className="border-t border-white/10 pt-5">
                    <div className="mb-3">
                        <h3 className="text-sm font-semibold text-[#f3ecf7]">Verification documents</h3>
                        <p className="text-xs text-[#9c8aa8]">Upload or replace Aadhaar Card (PDF) and College ID Card (PNG). Optional for drafts if members upload them via the join link.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FileDropzone
                            label="Aadhaar card (PDF)"
                            hint="Drop PDF here or click to browse (max 5 MB)"
                            accept="application/pdf,.pdf"
                            allowedMimeTypes={['application/pdf']}
                            allowedExtensions={['pdf']}
                            file={aadharFile}
                            existingUploaded={editing && Boolean(member?.aadhar_uploaded)}
                            onFileSelect={setAadharFile}
                            disabled={saving}
                            kind="file"
                        />
                        <FileDropzone
                            label="College ID card (PNG)"
                            hint="Drop PNG image here or click to browse (max 5 MB)"
                            accept="image/png,.png"
                            allowedMimeTypes={['image/png']}
                            allowedExtensions={['png']}
                            file={collegeIdFile}
                            existingUploaded={editing && Boolean(member?.college_id_uploaded)}
                            onFileSelect={setCollegeIdFile}
                            disabled={saving}
                            kind="image"
                        />
                    </div>
                </div>
                <div className="border-t border-white/10 pt-5">
                    <PassStayFields
                        idPrefix={formIdAttr}
                        catalog={catalog}
                        gender={values.gender}
                        passTier={values.pass_tier}
                        variant={values.accommodation_variant}
                        onChange={handleChange}
                        errors={errors}
                        disabled={saving}
                    />
                </div>
            </form>
        </Modal>
    )
}
