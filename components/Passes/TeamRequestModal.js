import { useContext, useState } from 'react'
import { CheckCircle2, Flag, Trophy } from 'lucide-react'
import Modal from '../Fest/Modal'
import { AuthContext } from '../authContext'
import { api } from '../../lib/api'
import { festErrorMessage } from '../../lib/fest'
import { useRegistrableEvents } from '../../lib/useFestCatalog'
import { Alert, Button, Checkbox, Field, Input, Select, cx, inputClass } from '../Fest/ui'

const TYPES = [
    { value: 'CONTINGENT', label: 'Contingent', hint: 'College delegation, any events', icon: Flag },
    { value: 'GROUP', label: 'Group', hint: 'A squad for one event', icon: Trophy },
]

const FIELD_ORDER = ['college_name', 'leader_name', 'leader_email', 'leader_phone', 'expected_members', 'event_id']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?\d{10,15}$/

const cleanPhone = (value) => String(value || '').replace(/[\s-]/g, '')

const validate = (type, values) => {
    const errors = {}
    if (values.college_name.trim().length < 2) errors.college_name = 'Enter your college name.'
    if (values.leader_name.trim().length < 2) errors.leader_name = 'Enter your full name.'
    if (!EMAIL.test(values.leader_email.trim())) errors.leader_email = 'Enter a valid email address.'
    if (!PHONE.test(cleanPhone(values.leader_phone))) errors.leader_phone = 'Enter a phone number with 10 to 15 digits.'
    const count = Number(values.expected_members)
    if (!Number.isInteger(count) || count < 2 || count > 1000) errors.expected_members = 'Enter a team size between 2 and 1000.'
    if (type === 'GROUP' && !values.event_id) errors.event_id = 'Choose the event your group is entering.'
    return errors
}

const initialValues = (user) => ({
    college_name: user?.college_name || '',
    city: '',
    leader_name: user?.full_name || '',
    leader_email: user?.email_id || '',
    leader_phone: user?.phone_number ? String(user.phone_number) : '',
    expected_members: '',
    event_id: '',
    needs_accommodation: false,
    message: '',
})

function TypePicker({ value, onChange }) {
    return (
        <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">Registration type</legend>
            <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
                {TYPES.map((type) => {
                    const Icon = type.icon
                    const selected = value === type.value
                    return (
                        <label
                            key={type.value}
                            htmlFor={`tr-type-${type.value}`}
                            className={cx(
                                'flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-[#e7c165]',
                                selected
                                    ? 'border-[#e7c165] bg-[rgba(212,175,78,0.12)]'
                                    : 'border-[rgba(212,175,78,0.22)] bg-[#241530] hover:border-[rgba(212,175,78,0.55)]'
                            )}
                        >
                            <input
                                id={`tr-type-${type.value}`}
                                type="radio"
                                name="team-request-type"
                                value={type.value}
                                checked={selected}
                                onChange={() => onChange(type.value)}
                                className="sr-only"
                            />
                            <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[rgba(212,175,78,0.14)] text-[#e7c165]"
                                aria-hidden="true"
                            >
                                <Icon size={18} />
                            </span>
                            <span className="min-w-0">
                                <span className="block text-sm font-semibold text-[#f3ecf7]">{type.label}</span>
                                <span className="block text-xs text-[#a998b5]">{type.hint}</span>
                            </span>
                        </label>
                    )
                })}
            </div>
        </fieldset>
    )
}

function EventSelect({ value, onChange, error, enabled }) {
    const { events, loading, error: loadError, refresh } = useRegistrableEvents(enabled)
    const standalone = events.filter((event) => !event.parent)
    const groups = events.reduce((acc, event) => {
        if (!event.parent) return acc
        acc[event.parent] = [...(acc[event.parent] || []), event]
        return acc
    }, {})

    return (
        <Field id="tr-event_id" label="Event" required error={error || loadError} hint="Groups are tied to one event.">
            <div className="flex gap-2">
                <Select id="tr-event_id" value={value} onChange={onChange} disabled={loading} error={error || loadError} hint="Groups are tied to one event.">
                    <option value="">{loading ? 'Loading events…' : 'Choose an event'}</option>
                    {standalone.length > 0 && (
                        <optgroup label="Events">
                            {standalone.map((event) => (
                                <option key={event.id} value={event.id}>
                                    {event.name}
                                </option>
                            ))}
                        </optgroup>
                    )}
                    {Object.entries(groups).map(([parent, items]) => (
                        <optgroup key={parent} label={parent}>
                            {items.map((event) => (
                                <option key={event.id} value={event.id}>
                                    {event.name}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </Select>
                {loadError && (
                    <Button variant="secondary" onClick={refresh} className="shrink-0">
                        Retry
                    </Button>
                )}
            </div>
        </Field>
    )
}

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

export default function TeamRequestModal({ initialType = 'CONTINGENT', onClose }) {
    const auth = useContext(AuthContext)
    const [type, setType] = useState(initialType)
    const [values, setValues] = useState(() => initialValues(auth?.state?.user))
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)
    const [serverError, setServerError] = useState('')
    const [result, setResult] = useState(null)

    const update = (key) => (event) => {
        const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
        setValues((current) => ({ ...current, [key]: value }))
        if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
    }

    const submit = async (event) => {
        event.preventDefault()
        const found = validate(type, values)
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
                event_id: type === 'GROUP' ? values.event_id : undefined,
                needs_accommodation: values.needs_accommodation,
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

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            dismissible={!submitting}
            title="Request registration for your college"
            description="Tell us about your team. The Anwesha team will reply by email with your private registration link."
            footer={footer}
        >
            {result ? (
                <SuccessView result={result} />
            ) : (
                <form id="team-request-form" onSubmit={submit} noValidate className="space-y-5">
                    <TypePicker value={type} onChange={setType} />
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
                        <Field id="tr-city" label="City" hint="Optional">
                            <Input id="tr-city" value={values.city} onChange={update('city')} autoComplete="address-level2" maxLength={80} hint="Optional" />
                        </Field>
                        <Field id="tr-expected_members" label="Expected members" required error={errors.expected_members} hint="Including you, 2 to 1000">
                            <Input
                                id="tr-expected_members"
                                type="number"
                                inputMode="numeric"
                                min={2}
                                max={1000}
                                value={values.expected_members}
                                onChange={update('expected_members')}
                                error={errors.expected_members}
                                hint="Including you, 2 to 1000"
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
                        {type === 'GROUP' && (
                            <div className="sm:col-span-2">
                                <EventSelect value={values.event_id} onChange={update('event_id')} error={errors.event_id} enabled={type === 'GROUP'} />
                            </div>
                        )}
                        <Field id="tr-message" label="Anything else?" hint="Optional, up to 1000 characters" className="sm:col-span-2">
                            <textarea
                                id="tr-message"
                                rows={3}
                                maxLength={1000}
                                value={values.message}
                                onChange={update('message')}
                                aria-describedby="tr-message-hint"
                                className={inputClass(false, 'resize-y')}
                            />
                        </Field>
                    </div>
                    <Checkbox
                        id="tr-needs_accommodation"
                        checked={values.needs_accommodation}
                        onChange={update('needs_accommodation')}
                        label="We will need on-campus stays"
                        description="Basic and Pro stays cover all 3 days and are booked along with passes."
                    />
                </form>
            )}
        </Modal>
    )
}
