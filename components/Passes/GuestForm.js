import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { bookAsGuest } from '../../lib/guestBooking'
import { festErrorMessage, formatINR, isBedGender } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import { EMPTY_PERSON, cleanAadhar, personPayload, validatePerson } from '../../lib/person'
import FileDropzone from '../Fest/FileDropzone'
import PersonFields from '../Fest/PersonFields'
import { AADHAAR_FILE, COLLEGE_ID_FILE } from '../Fest/documents'
import { Alert, Button, ButtonLink } from '../Fest/ui'

const FORM_ID = 'guest-pass'
const ACCOUNT_NOTE = 'Your pass goes to the Anwesha account with this email. If there is none, we make one and email you the login details.'

const FIELD_OF_CODE = {
    PASS_EXISTS: 'email_id',
    AADHAAR_INVALID: 'aadhar_number',
    AADHAAR_USED: 'aadhar_number',
    AADHAR_REQUIRED: 'aadhar_number',
}

const messageOf = (result) =>
    result.code === 'PASS_EXISTS'
        ? 'This email already has a fest pass. Log in with it to see your pass.'
        : festErrorMessage(result).replace(/^Person 1: /, '')

const findMistakes = (values, files, withStay) => {
    const mistakes = validatePerson(values)
    if (!cleanAadhar(values.aadhar_number)) mistakes.aadhar_number = 'Enter the 12-digit Aadhaar number.'
    if (withStay && values.gender && !isBedGender(values.gender)) {
        mistakes.gender = 'The pass comes with a bed, and beds are separate for men and women. Choose Male or Female, or contact us.'
    }
    if (!files.aadhar) mistakes.aadhar_file = 'Add your Aadhaar card.'
    if (!files.collegeId) mistakes.college_id_file = 'Add your college ID card.'
    return mistakes
}

/** Books the pass for one person who is not logged in, then opens the payment. */
export default function GuestForm({ loginHref, passTier, withStay, price, onCatalogChange }) {
    const router = useRouter()
    const [values, setValues] = useState(EMPTY_PERSON)
    const [files, setFiles] = useState({ aadhar: null, collegeId: null })
    const [blocked, setBlocked] = useState({ aadhar: false, collegeId: false })
    const [errors, setErrors] = useState({})
    const [failure, setFailure] = useState(null)
    const [busy, setBusy] = useState(false)
    const attempt = useRef({ uploaded: new Map(), requestId: '', sent: '' })

    // After a failed try the first wrong field gets the focus. Typing only removes errors, so it never moves
    const [tries, setTries] = useState(0)
    useEffect(() => {
        if (tries) document.querySelector(`#${FORM_ID} [aria-invalid="true"]`)?.focus()
    }, [tries])

    const change = (field, value) => {
        setValues((current) => ({ ...current, [field]: value }))
        setErrors((current) => ({ ...current, [field]: undefined }))
        setFailure(null)
    }

    const chooseFile = (name, field) => (file) => {
        setFiles((current) => ({ ...current, [name]: file }))
        setErrors((current) => ({ ...current, [field]: undefined }))
        setFailure(null)
    }

    const blockFile = (name) => (value) => setBlocked((current) => ({ ...current, [name]: value }))

    const fail = (mistakes, error) => {
        setBusy(false)
        setErrors(mistakes)
        setFailure(error)
        setTries((count) => count + 1)
    }

    const submit = async (event) => {
        event.preventDefault()
        if (busy || blocked.aadhar || blocked.collegeId) return
        const mistakes = findMistakes(values, files, withStay)
        if (Object.keys(mistakes).length) {
            fail(mistakes, { message: 'Please fix the highlighted fields.' })
            return
        }
        setErrors({})
        setFailure(null)
        setBusy(true)

        const result = await bookAsGuest(
            { person: personPayload(values), aadharFile: files.aadhar, collegeIdFile: files.collegeId, passTier, accommodation: withStay },
            attempt.current
        )
        if (!result.ok) {
            const message = messageOf(result)
            const field = FIELD_OF_CODE[result.code]
            if (['PASSES_CLOSED', 'ACCOMMODATION_CLOSED', 'ROOMS_FULL'].includes(result.code)) onCatalogChange()
            fail(field ? { [field]: message } : {}, { code: result.code, message })
            return
        }

        const { order, guest_token: token, payment_required: paymentRequired } = result.data
        if (!paymentRequired) {
            router.push(`/payment-status?booking=${encodeURIComponent(order.order_id)}&success=true`)
            return
        }
        const payment = await payForOrder(order.order_id, token)
        if (!payment.ok) {
            fail({}, payment)
            return
        }
        setBusy(false)
    }

    return (
        <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-6">
            <PersonFields
                idPrefix={FORM_ID}
                values={values}
                errors={errors}
                onChange={change}
                disabled={busy}
                emailHint={ACCOUNT_NOTE}
                aadharHint="12 digits."
                aadharRequired
            />
            <div className="border-t border-white/10 pt-5">
                <h3 className="text-sm font-semibold">Your documents</h3>
                <p className="mb-3 text-xs text-[#9c8aa8]">We check these before your ticket opens. Only the Anwesha team can see them.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <FileDropzone
                        {...AADHAAR_FILE}
                        required
                        file={files.aadhar}
                        error={errors.aadhar_file}
                        onFileSelect={chooseFile('aadhar', 'aadhar_file')}
                        onBlockedChange={blockFile('aadhar')}
                        disabled={busy}
                    />
                    <FileDropzone
                        {...COLLEGE_ID_FILE}
                        required
                        file={files.collegeId}
                        error={errors.college_id_file}
                        onFileSelect={chooseFile('collegeId', 'college_id_file')}
                        onBlockedChange={blockFile('collegeId')}
                        disabled={busy}
                    />
                </div>
            </div>
            {failure && (
                <Alert
                    tone="danger"
                    action={
                        failure.code === 'PASS_EXISTS' && (
                            <ButtonLink href={loginHref} variant="secondary" size="sm">
                                Log in
                            </ButtonLink>
                        )
                    }
                >
                    {failure.message}
                </Alert>
            )}
            <Button type="submit" className="w-full" loading={busy} loadingLabel="Starting payment…" disabled={blocked.aadhar || blocked.collegeId}>
                Pay {formatINR(price)}
            </Button>
        </form>
    )
}
