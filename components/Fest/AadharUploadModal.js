import { useEffect, useId, useState } from 'react'
import { FileUp, ShieldCheck } from 'lucide-react'
import Modal from './Modal'
import { Alert, Button, Field, Input } from './ui'
import { api, uploadToSignedUrl } from '../../lib/api'

const MAX_BYTES = 5 * 1024 * 1024
const TYPE_BY_EXTENSION = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg']

const detectContentType = (file) => {
    const declared = String(file?.type || '').toLowerCase()
    if (declared === 'image/jpg') return 'image/jpeg'
    if (ALLOWED_TYPES.includes(declared)) return declared
    const extension = String(file?.name || '').split('.').pop().toLowerCase()
    return TYPE_BY_EXTENSION[extension] || ''
}

const formatSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

const websiteUploadUrl = (contentType) => api.get('/fest/aadhar/upload-url', { query: { contentType } })
const websiteSave = (payload) => api.post('/fest/aadhar', payload)

export default function AadharUploadModal({
    open,
    onClose,
    onUploaded,
    title = 'Upload your Aadhaar card',
    description = 'We need a copy of your Aadhaar card for entry verification at the fest.',
    requestUploadUrl = websiteUploadUrl,
    saveUpload = websiteSave,
    numberRequired = true,
    initialNumber = '',
}) {
    const fileInputId = useId()
    const numberInputId = useId()
    const [file, setFile] = useState(null)
    const [number, setNumber] = useState(initialNumber)
    const [fileError, setFileError] = useState('')
    const [numberError, setNumberError] = useState('')
    const [formError, setFormError] = useState('')
    const [step, setStep] = useState('')

    useEffect(() => {
        if (!open) return
        setFile(null)
        setNumber(initialNumber || '')
        setFileError('')
        setNumberError('')
        setFormError('')
        setStep('')
    }, [open, initialNumber])

    const busy = Boolean(step)

    const handleFile = (event) => {
        const selected = event.target.files?.[0]
        setFormError('')
        if (!selected) return
        const contentType = detectContentType(selected)
        if (!contentType) {
            setFile(null)
            setFileError('Choose a PDF, PNG or JPG file.')
            event.target.value = ''
            return
        }
        if (selected.size > MAX_BYTES) {
            setFile(null)
            setFileError(`This file is ${formatSize(selected.size)}. The limit is 5 MB.`)
            event.target.value = ''
            return
        }
        setFileError('')
        setFile(selected)
    }

    const validate = () => {
        let valid = true
        if (!file) {
            setFileError('Choose your Aadhaar card file.')
            valid = false
        }
        const digits = number.replace(/\s+/g, '')
        if ((numberRequired || digits) && !/^\d{12}$/.test(digits)) {
            setNumberError('Enter the 12-digit Aadhaar number.')
            valid = false
        } else {
            setNumberError('')
        }
        return valid
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (busy || !validate()) return
        const contentType = detectContentType(file)
        const digits = number.replace(/\s+/g, '')
        setFormError('')

        setStep('Preparing secure upload…')
        const target = await requestUploadUrl(contentType)
        if (!target.ok || !target.data.upload_url) {
            setStep('')
            setFormError(target.message || 'Could not start the upload. Please try again.')
            return
        }

        setStep('Uploading file…')
        const uploaded = await uploadToSignedUrl(target.data.upload_url, file, contentType)
        if (!uploaded) {
            setStep('')
            setFormError('The upload failed. Check your connection and try again.')
            return
        }

        setStep('Saving…')
        const payload = { file_key: target.data.file_key }
        if (digits) payload.aadhar_number = digits
        const saved = await saveUpload(payload)
        setStep('')
        if (!saved.ok) {
            setFormError(saved.message || 'Could not save your Aadhaar card. Please try again.')
            return
        }
        onUploaded?.(saved.data)
    }

    return (
        <Modal
            open={open}
            onClose={busy ? undefined : onClose}
            dismissible={!busy}
            title={title}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={busy}>
                        Cancel
                    </Button>
                    <Button type="submit" form={fileInputId + '-form'} loading={busy} loadingLabel={step}>
                        Upload Aadhaar
                    </Button>
                </>
            }
        >
            <form id={fileInputId + '-form'} onSubmit={handleSubmit} className="space-y-5" noValidate>
                {formError && <Alert tone="danger">{formError}</Alert>}

                <Field id={fileInputId} label="Aadhaar card file" required error={fileError} hint="PDF, PNG or JPG, up to 5 MB.">
                    <label
                        htmlFor={fileInputId}
                        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-[rgba(212,175,78,0.35)] bg-[#241530] px-4 py-6 text-center transition hover:border-[#e7c165] focus-within:border-[#e7c165]"
                    >
                        <FileUp size={22} className="text-[#e7c165]" aria-hidden="true" />
                        <span className="text-sm font-semibold text-[#f3ecf7]">
                            {file ? file.name : 'Choose a file'}
                        </span>
                        <span className="text-xs text-[#9c8aa8]">
                            {file ? formatSize(file.size) : 'Tap to browse your device'}
                        </span>
                        <input
                            id={fileInputId}
                            type="file"
                            accept="application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg"
                            onChange={handleFile}
                            disabled={busy}
                            className="sr-only"
                            aria-invalid={Boolean(fileError) || undefined}
                            aria-describedby={fileError ? `${fileInputId}-error` : `${fileInputId}-hint`}
                        />
                    </label>
                </Field>

                <Field
                    id={numberInputId}
                    label="Aadhaar number"
                    required={numberRequired}
                    error={numberError}
                    hint={numberRequired ? '12 digits, no spaces.' : 'Optional if already provided.'}
                >
                    <Input
                        id={numberInputId}
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={14}
                        placeholder="XXXX XXXX XXXX"
                        value={number}
                        onChange={(event) => setNumber(event.target.value.replace(/[^\d\s]/g, ''))}
                        disabled={busy}
                        error={numberError}
                        hint={numberRequired ? '12 digits, no spaces.' : 'Optional if already provided.'}
                    />
                </Field>

                <p className="flex items-start gap-2 text-xs text-[#9c8aa8]">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    Your document is uploaded directly to secure storage and is only used for identity checks at the fest.
                </p>
            </form>
        </Modal>
    )
}
