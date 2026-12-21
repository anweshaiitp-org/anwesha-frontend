import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { ImagePlus, ShieldCheck, X } from 'lucide-react'
import { loginUrl, uploadToSignedUrl } from '../../lib/api'
import {
    NOTE_LIMIT,
    PROOF_MAX_BYTES,
    STALE_PROOF_CODES,
    describeProofError,
    formatFileSize,
    normalizeRazorpayId,
    proofContentType,
    razorpayIdError,
    requestProofUpload,
    submitPaymentProof,
} from '../../lib/externalPayment'
import { GlassCard } from '../Fest/festive'
import { Alert, Button, Field, Input, buttonClass, inputClass } from '../Fest/ui'

const FILE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'

export default function ProofForm({ payment, correcting = false, focusOnMount = false, onSubmitted, onCancel, onStale }) {
    const router = useRouter()
    const baseId = useId()
    const ids = { title: `${baseId}-title`, razorpayId: `${baseId}-razorpay`, screenshot: `${baseId}-screenshot`, note: `${baseId}-note` }
    const fileRef = useRef(null)
    const [razorpayId, setRazorpayId] = useState(payment.external_payment_id || '')
    const [note, setNote] = useState(payment.payer_note || '')
    const [file, setFile] = useState(null)
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [step, setStep] = useState('')
    const busy = Boolean(step)

    useEffect(() => {
        if (focusOnMount) document.getElementById(ids.razorpayId)?.focus()
    }, [focusOnMount, ids.razorpayId])

    const clearError = (field) => {
        setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
        setFormError('')
    }

    const focusField = (field) => window.requestAnimationFrame(() => document.getElementById(ids[field])?.focus())

    const clearFile = () => {
        setFile(null)
        if (fileRef.current) fileRef.current.value = ''
    }

    const handleFile = (event) => {
        const selected = event.target.files?.[0]
        clearError('screenshot')
        if (!selected) return
        if (!proofContentType(selected)) {
            clearFile()
            setErrors((current) => ({ ...current, screenshot: 'Choose a PNG, JPG or WebP image.' }))
            return
        }
        if (selected.size > PROOF_MAX_BYTES) {
            clearFile()
            setErrors((current) => ({ ...current, screenshot: `This image is ${formatFileSize(selected.size)}. The limit is 5 MB.` }))
            return
        }
        setFile(selected)
    }

    const handleFailure = (result) => {
        if (result.status === 401) {
            router.replace(loginUrl(router.asPath))
            return
        }
        if (STALE_PROOF_CODES.includes(result.code)) onStale?.()
        const { field, message } = describeProofError(result)
        if (field) {
            setErrors({ [field]: message })
            focusField(field)
            return
        }
        setFormError(message)
    }

    const uploadScreenshot = async () => {
        const contentType = proofContentType(file)
        setStep('Preparing upload…')
        const target = await requestProofUpload(payment.payment_id, contentType)
        if (!target.ok || !target.data.upload_url || !target.data.proof_key) {
            handleFailure(target.ok ? { code: null, message: 'Could not start the screenshot upload. Please try again.' } : target)
            return null
        }
        setStep('Uploading screenshot…')
        const uploaded = await uploadToSignedUrl(target.data.upload_url, file, target.data.content_type || contentType)
        if (!uploaded) {
            setErrors({ screenshot: 'The screenshot upload failed. Check your connection and try again, or remove it and submit without one.' })
            return null
        }
        return target.data.proof_key
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (busy) return
        const cleanId = normalizeRazorpayId(razorpayId)
        const cleanNote = note.trim()
        const found = {
            razorpayId: razorpayIdError(cleanId) || undefined,
            note: cleanNote.length > NOTE_LIMIT ? `Keep the note within ${NOTE_LIMIT} characters.` : undefined,
        }
        setRazorpayId(cleanId)
        setErrors(found)
        setFormError('')
        const invalid = ['razorpayId', 'note'].find((field) => found[field])
        if (invalid) {
            focusField(invalid)
            return
        }

        let proofKey
        if (file) {
            proofKey = await uploadScreenshot()
            if (!proofKey) {
                setStep('')
                return
            }
        }

        setStep('Submitting…')
        const result = await submitPaymentProof(payment.payment_id, {
            razorpay_payment_id: cleanId,
            proof_key: proofKey,
            note: cleanNote || undefined,
        })
        setStep('')
        if (!result.ok) {
            handleFailure(result)
            return
        }
        onSubmitted?.(result.data)
    }

    const screenshotHint =
        payment.has_screenshot && !file
            ? 'Your earlier screenshot is kept. Attach a new one only to replace it.'
            : 'Optional. A screenshot of your Razorpay receipt helps us verify faster.'

    return (
        <GlassCard as="section" aria-labelledby={ids.title} className="p-5 sm:p-7">
            <h2 id={ids.title} className="font-display text-2xl text-[#f7f0fa] sm:text-3xl">
                {correcting ? 'Correct your payment details' : "I've paid"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#a998b5]">
                Submit the Razorpay payment ID from your receipt. Our team checks it against Razorpay and confirms your booking.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                {formError && <Alert tone="danger">{formError}</Alert>}

                <fieldset disabled={busy} className="min-w-0 space-y-5">
                    <legend className="sr-only">Payment details</legend>

                    <Field id={ids.razorpayId} label="Razorpay payment ID" required error={errors.razorpayId} hint="Starts with pay_, for example pay_XXXXXXXXXXXXXX.">
                        <Input
                            id={ids.razorpayId}
                            name="razorpay_payment_id"
                            value={razorpayId}
                            onChange={(event) => {
                                setRazorpayId(event.target.value)
                                clearError('razorpayId')
                            }}
                            error={errors.razorpayId}
                            hint="Starts with pay_, for example pay_XXXXXXXXXXXXXX."
                            aria-required="true"
                            autoComplete="off"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            maxLength={40}
                            placeholder="pay_XXXXXXXXXXXXXX"
                            className="font-mono"
                        />
                    </Field>

                    <Field id={ids.screenshot} label="Payment screenshot" error={errors.screenshot} hint={screenshotHint}>
                        <label
                            htmlFor={ids.screenshot}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[rgba(212,175,78,0.35)] bg-[#241530] px-4 py-3.5 transition hover:border-[#e7c165] focus-within:border-[#e7c165] focus-within:ring-2 focus-within:ring-[rgba(231,193,101,0.25)]"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[rgba(212,175,78,0.12)] text-[#e7c165]" aria-hidden="true">
                                <ImagePlus size={20} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-[#f3ecf7]">{file ? file.name : 'Add a screenshot'}</span>
                                <span className="block text-xs text-[#9c8aa8]">{file ? formatFileSize(file.size) : 'PNG, JPG or WebP, up to 5 MB'}</span>
                            </span>
                            <input
                                ref={fileRef}
                                id={ids.screenshot}
                                type="file"
                                accept={FILE_ACCEPT}
                                onChange={handleFile}
                                className="sr-only"
                                aria-invalid={Boolean(errors.screenshot) || undefined}
                                aria-describedby={errors.screenshot ? `${ids.screenshot}-error` : `${ids.screenshot}-hint`}
                            />
                        </label>
                        {file && (
                            <button type="button" onClick={clearFile} className={buttonClass('ghost', 'sm', 'self-start')}>
                                <X size={14} aria-hidden="true" />
                                Remove screenshot
                            </button>
                        )}
                    </Field>

                    <Field id={ids.note} label="Note for the Anwesha team" error={errors.note} hint={`Optional. ${note.length}/${NOTE_LIMIT} characters.`}>
                        <textarea
                            id={ids.note}
                            name="note"
                            rows={3}
                            maxLength={NOTE_LIMIT}
                            placeholder="Anything our team should know, like the payer's name if someone else paid."
                            value={note}
                            onChange={(event) => {
                                setNote(event.target.value)
                                clearError('note')
                            }}
                            className={inputClass(Boolean(errors.note), 'min-h-[96px] resize-y')}
                            aria-invalid={Boolean(errors.note) || undefined}
                            aria-describedby={errors.note ? `${ids.note}-error` : `${ids.note}-hint`}
                        />
                    </Field>
                </fieldset>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                    {onCancel && (
                        <Button variant="ghost" onClick={onCancel} disabled={busy}>
                            Cancel
                        </Button>
                    )}
                    <Button type="submit" size="lg" loading={busy} loadingLabel={step} className="w-full sm:w-auto">
                        {correcting ? 'Update payment details' : 'Submit payment details'}
                    </Button>
                </div>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-[#9c8aa8]">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    Submit only after paying. Every payment ID is checked against Razorpay before your booking is confirmed.
                </p>
            </form>
        </GlassCard>
    )
}
