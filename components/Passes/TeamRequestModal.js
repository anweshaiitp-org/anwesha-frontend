import { useContext, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import Modal from '../Fest/Modal'
import { AuthContext } from '../authContext'
import { api } from '../../lib/api'
import { TEAM_SIZE, festErrorMessage } from '../../lib/fest'
import { Alert, Button, Field, Input, inputClass } from '../Fest/ui'
import styles from './Passes.module.css'

const FIELD_ORDER = ['college_name', 'leader_name', 'leader_email', 'leader_phone', 'expected_members']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?\d{10,15}$/

const cleanPhone = (value) => String(value || '').replace(/[\s-]/g, '')

const COPY = {
    CONTINGENT: {
        title: 'Bring your college',
        description: 'Tell us about your contingent and we will send your private registration link.',
        size: 'A contingent needs',
        next: ['We read your request and contact you.', 'You get a private link by email.', 'You sign up first, then your members join on the same link.'],
    },
    GROUP: {
        title: 'Bring your friends',
        description: 'Tell us about your group and we will contact you about the price.',
        size: 'A group request needs',
        next: ['We read your request and contact you about the price and the payment.', 'You get a private link by email.', 'Everyone in the group fills in their own details on that link.'],
    },
}

const validate = (values, type) => {
    const errors = {}
    if (values.college_name.trim().length < 2) errors.college_name = 'Enter your college name.'
    if (values.leader_name.trim().length < 2) errors.leader_name = 'Enter your full name.'
    if (!EMAIL.test(values.leader_email.trim())) errors.leader_email = 'Enter a valid email address.'
    if (!PHONE.test(cleanPhone(values.leader_phone))) errors.leader_phone = 'Enter a phone number with 10 to 15 digits.'
    const count = Number(values.expected_members)
    const { min, max } = TEAM_SIZE[type]
    if (!Number.isInteger(count) || count < min || count > max) errors.expected_members = `${COPY[type].size} ${min} to ${max} people.`
    return errors
}

const initialValues = (user) => ({
    college_name: user?.college_name || '',
    city: '',
    leader_name: user?.full_name || '',
    leader_email: user?.email_id || '',
    leader_phone: user?.phone_number ? String(user.phone_number) : '',
    expected_members: '',
    message: '',
})

function SuccessView({ result }) {
    return (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 size={48} className="text-emerald-300" aria-hidden="true" />
            <p className="font-display text-2xl text-[#f7f0fa]">{result.duplicate ? 'We already have your request' : 'Request received'}</p>
            {result.message && <p className="max-w-md text-sm text-[#c3b5cd]">{result.message}</p>}
            {result.requestId && (
                <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-[#e9ddf0]">
                    Request ID <span className="font-mono font-semibold text-[#F2E279]">{result.requestId}</span>
                </p>
            )}
            {!result.duplicate && <p className="max-w-md text-xs text-[#a998b5]">A confirmation email is on its way to {result.email}.</p>}
        </div>
    )
}

/** `type` is CONTINGENT or GROUP. Both are saved with the team requests in the admin panel. */
export default function TeamRequestModal({ type = 'CONTINGENT', needsStay = true, onClose }) {
    const copy = COPY[type]
    const auth = useContext(AuthContext)
    const [values, setValues] = useState(() => initialValues(auth?.state?.user))
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)
    const [serverError, setServerError] = useState('')
    const [result, setResult] = useState(null)

    const size = TEAM_SIZE[type]
    const membersHint = `Including you, ${size.min} to ${size.max}`

    const update = (key) => (event) => {
        const { value } = event.target
        setValues((current) => ({ ...current, [key]: value }))
        if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
    }

    const submit = async (event) => {
        event.preventDefault()
        const found = validate(values, type)
        setErrors(found)
        const first = FIELD_ORDER.find((key) => found[key])
        if (first) {
            document.getElementById(`tr-${first}`)?.focus()
            return
        }
        setSubmitting(true)
        setServerError('')
        const email = values.leader_email.trim()
        const response = await api.post(
            '/fest/team-requests',
            {
                request_type: type,
                college_name: values.college_name.trim(),
                city: values.city.trim() || undefined,
                leader_name: values.leader_name.trim(),
                leader_email: email,
                leader_phone: cleanPhone(values.leader_phone),
                expected_members: Number(values.expected_members),
                needs_accommodation: needsStay, // every contingent member gets a pass and accommodation
                message: values.message.trim() || undefined,
            },
            { auth: false }
        )
        setSubmitting(false)
        if (response.ok) {
            setResult({
                duplicate: Boolean(response.data?.duplicate),
                requestId: response.data?.request?.request_id || '',
                message: response.data?.message || '',
                email,
            })
            return
        }
        if (response.status === 429) {
            setServerError(response.message || 'Too many requests from your network. Please try again in an hour.')
            return
        }
        setServerError(festErrorMessage(response, 'We could not send your request. Please try again.'))
    }

    const footer = result ? (
        <Button onClick={onClose}>Done</Button>
    ) : (
        <>
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
                Cancel
            </Button>
            <Button type="submit" form="team-request-form" loading={submitting} loadingLabel="Sending…">
                Send request
            </Button>
        </>
    )

    const next = (
        <div className={styles.requestNext}>
            <h3>What happens next</h3>
            <ol>
                {copy.next.map((step) => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
        </div>
    )

    return (
        <div className={styles.request}>
            <Modal
                open
                banner={next}
                onClose={onClose}
                size="lg"
                dismissible={!submitting}
                title={copy.title}
                description={copy.description}
                footer={footer}
            >
                {result ? (
                    <SuccessView result={result} />
                ) : (
                    <form id="team-request-form" onSubmit={submit} noValidate className="space-y-5">
                        {serverError && <Alert tone="danger">{serverError}</Alert>}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field id="tr-college_name" label="College name" required error={errors.college_name} className="sm:col-span-2">
                                <Input
                                    id="tr-college_name"
                                    value={values.college_name}
                                    onChange={update('college_name')}
                                    autoComplete="organization"
                                    maxLength={150}
                                    error={errors.college_name}
                                />
                            </Field>
                            <Field id="tr-city" label="City (optional)">
                                <Input id="tr-city" value={values.city} onChange={update('city')} autoComplete="address-level2" maxLength={80} />
                            </Field>
                            <Field id="tr-expected_members" label={type === 'GROUP' ? 'How many people?' : 'Expected members'} required error={errors.expected_members} hint={membersHint}>
                                <Input
                                    id="tr-expected_members"
                                    type="number"
                                    inputMode="numeric"
                                    min={size.min}
                                    max={size.max}
                                    value={values.expected_members}
                                    onChange={update('expected_members')}
                                    error={errors.expected_members}
                                    hint={membersHint}
                                />
                            </Field>
                            <Field id="tr-leader_name" label="Your name" required error={errors.leader_name}>
                                <Input
                                    id="tr-leader_name"
                                    value={values.leader_name}
                                    onChange={update('leader_name')}
                                    autoComplete="name"
                                    maxLength={100}
                                    error={errors.leader_name}
                                />
                            </Field>
                            <Field id="tr-leader_phone" label="Phone" required error={errors.leader_phone}>
                                <Input
                                    id="tr-leader_phone"
                                    type="tel"
                                    inputMode="tel"
                                    value={values.leader_phone}
                                    onChange={update('leader_phone')}
                                    autoComplete="tel"
                                    maxLength={20}
                                    error={errors.leader_phone}
                                />
                            </Field>
                            <Field
                                id="tr-leader_email"
                                label="Email"
                                required
                                error={errors.leader_email}
                                hint="Your registration link is sent here"
                                className="sm:col-span-2"
                            >
                                <Input
                                    id="tr-leader_email"
                                    type="email"
                                    value={values.leader_email}
                                    onChange={update('leader_email')}
                                    autoComplete="email"
                                    error={errors.leader_email}
                                    hint="Your registration link is sent here"
                                />
                            </Field>
                            <Field id="tr-message" label="Anything else? (optional)" className="sm:col-span-2">
                                <textarea
                                    id="tr-message"
                                    rows={3}
                                    maxLength={1000}
                                    value={values.message}
                                    onChange={update('message')}
                                    className={inputClass(false, 'resize-y')}
                                />
                            </Field>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    )
}
