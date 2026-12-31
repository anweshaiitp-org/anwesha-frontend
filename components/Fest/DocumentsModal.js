import { useEffect, useId, useRef, useState } from 'react'
import { api, uploadToSignedUrl } from '../../lib/api'
import { festErrorMessage } from '../../lib/fest'
import { cleanAadhar } from '../../lib/person'
import FileDropzone from './FileDropzone'
import Modal from './Modal'
import { AADHAAR_FILE, COLLEGE_ID_FILE, contentTypeOf } from './documents'
import { Alert, Button, Field, Input } from './ui'

/**
 * Asks one person for their Aadhaar card and college ID. `routes(document)` gives the API of 'aadhar' or 'college-id':
 * where to get an upload link, and how to save the file. `onClose` gets true when one document was saved already.
 */
export default function DocumentsModal({ open, title, description, hasAadhar = false, hasCollegeId = false, initialNumber = '', routes, onClose, onSaved }) {
    const formIdAttr = useId()
    const numberId = useId()
    const [aadharFile, setAadharFile] = useState(null)
    const [collegeIdFile, setCollegeIdFile] = useState(null)
    const [aadharBlocked, setAadharBlocked] = useState(false)
    const [collegeIdBlocked, setCollegeIdBlocked] = useState(false)
    const [number, setNumber] = useState('')
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [step, setStep] = useState('')
    const savedRef = useRef({}) // Files already saved, so a retry sends only the one that failed

    useEffect(() => {
        if (!open) return
        savedRef.current = {}
        setAadharFile(null)
        setCollegeIdFile(null)
        setNumber(initialNumber)
        setErrors({})
        setFormError('')
        setStep('')
    }, [open, initialNumber])

    const busy = Boolean(step)
    const close = () => onClose(Object.keys(savedRef.current).length > 0)

    const save = async (document, file, extra) => {
        if (savedRef.current[document] === file) return
        const { uploadUrl, send } = routes(document)
        const contentType = contentTypeOf(file)
        const target = await api.get(uploadUrl, { query: { contentType } })
        if (!target.ok || !target.data?.upload_url) throw new Error(festErrorMessage(target, 'Could not start the upload. Please try again.'))
        if (!(await uploadToSignedUrl(target.data.upload_url, file, contentType))) {
            throw new Error('The upload failed. Check your connection and try again.')
        }
        const saved = await send({ file_key: target.data.file_key, ...extra })
        if (!saved.ok) throw new Error(festErrorMessage(saved, 'Could not save this document. Please try again.'))
        savedRef.current[document] = file
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (busy || aadharBlocked || collegeIdBlocked) return
        const digits = cleanAadhar(number)
        const found = {}
        if (!aadharFile && !hasAadhar) found.aadhar = 'Add the Aadhaar card as a PDF.'
        if (!collegeIdFile && !hasCollegeId) found.collegeId = 'Add the college ID as a PNG, JPG or JPEG.'
        if (aadharFile && !/^\d{12}$/.test(digits)) found.number = 'Enter the 12-digit Aadhaar number.'
        setErrors(found)
        setFormError('')
        if (Object.keys(found).length > 0) return

        try {
            // The Aadhaar card goes last: saving it marks the documents of an account as uploaded
            if (collegeIdFile) {
                setStep('Uploading college ID…')
                await save('college-id', collegeIdFile)
            }
            if (aadharFile) {
                setStep('Uploading Aadhaar card…')
                await save('aadhar', aadharFile, { aadhar_number: digits })
            }
        } catch (error) {
            setStep('')
            setFormError(error.message)
            return
        }
        setStep('')
        onSaved()
    }

    return (
        <Modal
            open={open}
            onClose={busy ? undefined : close}
            dismissible={!busy}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="ghost" onClick={close} disabled={busy}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form={formIdAttr}
                        loading={busy}
                        loadingLabel={step}
                        disabled={aadharBlocked || collegeIdBlocked || (!aadharFile && !collegeIdFile)}
                    >
                        Upload documents
                    </Button>
                </>
            }
        >
            <form id={formIdAttr} onSubmit={handleSubmit} className="space-y-5" noValidate>
                {formError && <Alert tone="danger">{formError}</Alert>}
                <div className="grid gap-4 sm:grid-cols-2">
                    <FileDropzone
                        {...AADHAAR_FILE}
                        required={!hasAadhar}
                        file={aadharFile}
                        existingUploaded={hasAadhar}
                        onFileSelect={setAadharFile}
                        onBlockedChange={setAadharBlocked}
                        error={aadharFile ? '' : errors.aadhar}
                        disabled={busy}
                    />
                    <FileDropzone
                        {...COLLEGE_ID_FILE}
                        required={!hasCollegeId}
                        file={collegeIdFile}
                        existingUploaded={hasCollegeId}
                        onFileSelect={setCollegeIdFile}
                        onBlockedChange={setCollegeIdBlocked}
                        error={collegeIdFile ? '' : errors.collegeId}
                        disabled={busy}
                    />
                </div>
                {(!hasAadhar || aadharFile) && (
                    <Field id={numberId} label="Aadhaar number" required error={errors.number} hint="12 digits, no spaces.">
                        <Input
                            id={numberId}
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={14}
                            placeholder="XXXX XXXX XXXX"
                            value={number}
                            onChange={(event) => {
                                setNumber(event.target.value.replace(/[^\d\s]/g, ''))
                                setErrors((current) => ({ ...current, number: '' }))
                            }}
                            disabled={busy}
                            error={errors.number}
                            hint="12 digits, no spaces."
                        />
                    </Field>
                )}
            </form>
        </Modal>
    )
}
