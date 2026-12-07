import { useContext, useEffect, useState } from 'react'
import { CheckCircle2, UserPlus } from 'lucide-react'
import { AuthContext } from '../authContext'
import { api, uploadToSignedUrl } from '../../lib/api'
import { festErrorMessage, isBedGender, normalizeGender } from '../../lib/fest'
import { EMPTY_PERSON, personPayload, validatePerson } from '../../lib/person'
import PassStayFields from '../Portal/PassStayFields'
import FileDropzone from './FileDropzone'
import PersonFields from './PersonFields'
import { Alert, Button, LoadingBlock, Panel } from './ui'

export default function MemberJoinForm({ form: summaryForm }) {
    const auth = useContext(AuthContext)
    const [info, setInfo] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    const [values, setValues] = useState({
        ...EMPTY_PERSON,
        college_name: summaryForm.target_college || '',
        pass_tier: '',
        accommodation_variant: '',
    })
    const [aadharFile, setAadharFile] = useState(null)
    const [collegeIdFile, setCollegeIdFile] = useState(null)
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [step, setStep] = useState('')
    const [submitted, setSubmitted] = useState(null)

    useEffect(() => {
        let active = true
        const load = async () => {
            setLoading(true)
            const res = await api.get(`/fest/forms/${encodeURIComponent(summaryForm.form_id)}/member-info`, { auth: false })
            if (!active) return
            if (!res.ok) {
                setLoadError(festErrorMessage(res, 'Could not load registration details.'))
            } else {
                setInfo(res.data)
                const allowed = res.data?.catalog?.passes || []
                if (allowed.length === 1) {
                    setValues((cur) => ({ ...cur, pass_tier: cur.pass_tier || allowed[0].tier }))
                }
            }
            setLoading(false)
        }
        load()
        return () => {
            active = false
        }
    }, [summaryForm.form_id])

    useEffect(() => {
        const user = auth?.state?.user
        if (!user) return
        setValues((cur) => ({
            ...cur,
            full_name: cur.full_name || user.full_name || '',
            email_id: cur.email_id || user.email_id || '',
            phone_number: cur.phone_number || user.phone_number || '',
            gender: cur.gender || normalizeGender(user.gender) || '',
            dob: cur.dob || (user.dob && user.dob !== '2000-01-01' ? String(user.dob).slice(0, 10) : ''),
            college_name: cur.college_name || user.college_name || user.collage_name || summaryForm.target_college || '',
            college_id_number: cur.college_id_number || user.college_id_number || '',
            aadhar_number: cur.aadhar_number || user.aadhar_id_number || '',
        }))
    }, [auth?.state?.user, summaryForm.target_college])

    const handleChange = (field, value) => {
        setValues((current) => {
            const next = { ...current, [field]: value }
            if (field === 'gender' && !isBedGender(value)) next.accommodation_variant = ''
            return next
        })
        if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    }

    const portalForm = info?.form || summaryForm
    const catalog = info?.catalog || { passes: [], accommodation: { on_sale: false, variants: [] } }
    const spotsLeft = info?.spots_left ?? 1
    const closed = !portalForm.is_open || spotsLeft <= 0
    const busy = Boolean(step)

    const uploadDoc = async (file, docType, contentType) => {
        const res = await api.get(`/fest/forms/${encodeURIComponent(summaryForm.form_id)}/member-upload-url`, {
            auth: false,
            query: { doc_type: docType, contentType },
        })
        if (!res.ok || !res.data?.upload_url) {
            throw new Error(festErrorMessage(res, `Could not prepare ${docType} upload.`))
        }
        const ok = await uploadToSignedUrl(res.data.upload_url, file, contentType)
        if (!ok) throw new Error(`Failed to upload ${docType} file. Please try again.`)
        return res.data.file_key
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (busy || closed) return
        setFormError('')

        const nextErrors = validatePerson(values)
        if (!values.pass_tier) nextErrors.pass_tier = 'Choose a pass.'
        if (values.accommodation_variant && !isBedGender(values.gender)) {
            nextErrors.accommodation_variant = 'A bed needs gender Male or Female.'
        }
        const aadharDigits = String(values.aadhar_number || '').replace(/\s+/g, '')
        if (portalForm.require_aadhar && !aadharDigits) {
            nextErrors.aadhar_number = 'Enter your 12-digit Aadhaar number.'
        }
        if ((portalForm.require_aadhar || aadharDigits) && !aadharFile && portalForm.require_aadhar) {
            nextErrors.aadhar_file = 'Upload your Aadhaar card in PDF format.'
        }
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) {
            setFormError('Please fix the highlighted fields.')
            return
        }

        try {
            let aadharFileKey
            let collegeIdFileKey

            if (aadharFile) {
                setStep('Uploading Aadhaar PDF…')
                aadharFileKey = await uploadDoc(aadharFile, 'aadhar', 'application/pdf')
            }
            if (collegeIdFile) {
                setStep('Uploading College ID PNG…')
                collegeIdFileKey = await uploadDoc(collegeIdFile, 'college_id', 'image/png')
            }

            setStep('Adding you to team list…')
            const payload = {
                ...personPayload(values),
                pass_tier: values.pass_tier,
                ...(values.accommodation_variant ? { accommodation_variant: values.accommodation_variant } : {}),
                ...(aadharFileKey ? { aadhar_file_key: aadharFileKey } : {}),
                ...(collegeIdFileKey ? { college_id_file_key: collegeIdFileKey } : {}),
            }

            const result = await api.post(`/fest/forms/${encodeURIComponent(summaryForm.form_id)}/members`, payload, { auth: false })
            setStep('')
            if (!result.ok) {
                if (['DUPLICATE_MEMBER', 'PASS_EXISTS'].includes(result.code)) {
                    setErrors((cur) => ({ ...cur, email_id: festErrorMessage(result) }))
                }
                setFormError(festErrorMessage(result))
                return
            }
            setSubmitted(result.data.member)
        } catch (err) {
            setStep('')
            setFormError(err?.message || 'Submission failed. Please try again.')
        }
    }

    const resetForAnother = () => {
        setSubmitted(null)
        setAadharFile(null)
        setCollegeIdFile(null)
        setErrors({})
        setFormError('')
        setValues({
            ...EMPTY_PERSON,
            college_name: portalForm.target_college || '',
            pass_tier: catalog.passes?.length === 1 ? catalog.passes[0].tier : '',
            accommodation_variant: '',
        })
    }

    if (loading) {
        return <LoadingBlock label="Loading registration form…" />
    }

    if (loadError) {
        return <Alert tone="danger">{loadError}</Alert>
    }

    if (submitted) {
        return (
            <Panel className="text-center sm:p-10">
                <CheckCircle2 size={44} className="mx-auto text-emerald-300" aria-hidden="true" />
                <h2 className="mt-4 text-2xl font-bold">Added to Team List</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#c3b5cd]">
                    <strong className="text-[#f3ecf7]">{submitted.full_name}</strong> ({submitted.email_id}) has been added to your team leader&apos;s registration list.
                </p>
                <p className="mx-auto mt-2 max-w-md text-xs text-[#9c8aa8]">
                    Your team leader will review, confirm checkout, and register your team for events from their leader portal.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button variant="secondary" onClick={resetForAnother}>
                        <UserPlus size={16} aria-hidden="true" />
                        Add another member
                    </Button>
                </div>
            </Panel>
        )
    }

    return (
        <Panel>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                    <h2 className="text-xl font-bold">Member Registration Form</h2>
                    <p className="mt-1 text-sm text-[#c3b5cd]">
                        Fill in your details to join your team leader&apos;s registration list. Everything is finalized by your leader.
                    </p>
                </div>
                <span className="rounded-full border border-[rgba(212,175,78,0.3)] bg-[rgba(212,175,78,0.1)] px-3 py-1 text-xs font-semibold text-[#e7c165]">
                    {spotsLeft} spot{spotsLeft === 1 ? '' : 's'} remaining
                </span>
            </div>

            {closed && (
                <Alert tone="warning" className="mb-5">
                    {!portalForm.is_open ? 'This registration link is currently closed.' : 'This team link has reached its maximum member capacity.'}
                </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {formError && <Alert tone="danger">{formError}</Alert>}

                <PersonFields
                    idPrefix="member-join"
                    values={values}
                    errors={errors}
                    onChange={handleChange}
                    disabled={busy || closed}
                    collegeHint={portalForm.target_college ? 'Pre-filled from your contingent link.' : undefined}
                    aadharHint={portalForm.require_aadhar ? 'Required 12-digit Aadhaar number.' : 'Optional, 12 digits.'}
                />

                <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
                    <FileDropzone
                        label="Aadhaar Card (PDF)"
                        hint="PDF only · Max 5 MB"
                        required={Boolean(portalForm.require_aadhar)}
                        accept="application/pdf,.pdf"
                        allowedMimeTypes={['application/pdf']}
                        allowedExtensions={['pdf']}
                        file={aadharFile}
                        onFileSelect={(f) => {
                            setAadharFile(f)
                            if (errors.aadhar_file) setErrors((c) => ({ ...c, aadhar_file: undefined }))
                        }}
                        error={errors.aadhar_file}
                        disabled={busy || closed}
                        kind="file"
                    />
                    <FileDropzone
                        label="College ID Card (PNG)"
                        hint="PNG image only · Max 5 MB"
                        accept="image/png,.png"
                        allowedMimeTypes={['image/png']}
                        allowedExtensions={['png']}
                        file={collegeIdFile}
                        onFileSelect={(f) => {
                            setCollegeIdFile(f)
                            if (errors.college_id_file) setErrors((c) => ({ ...c, college_id_file: undefined }))
                        }}
                        error={errors.college_id_file}
                        disabled={busy || closed}
                        kind="image"
                    />
                </div>

                <div className="border-t border-white/10 pt-5">
                    <PassStayFields
                        idPrefix="member-join"
                        catalog={catalog}
                        gender={values.gender}
                        passTier={values.pass_tier}
                        variant={values.accommodation_variant}
                        onChange={handleChange}
                        errors={errors}
                        disabled={busy || closed}
                    />
                </div>

                <Button type="submit" size="lg" className="w-full" loading={busy} loadingLabel={step || 'Submitting…'} disabled={closed}>
                    Submit &amp; Join Team List
                </Button>
            </form>
        </Panel>
    )
}
