import { useState } from 'react'
import { api } from '../../lib/api'
import { festErrorMessage } from '../../lib/fest'
import { EMPTY_PERSON, personPayload, validatePerson } from '../../lib/person'
import PersonFields from './PersonFields'
import { Alert, Button } from './ui'

export default function LeaderSignupForm({ form, onRegistered, onLeaderExists }) {
    const [values, setValues] = useState({ ...EMPTY_PERSON, college_name: form.target_college || '' })
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const handleChange = (field, value) => {
        setValues((current) => ({ ...current, [field]: value }))
        if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (submitting) return
        setFormError('')
        const nextErrors = validatePerson(values)
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) {
            setFormError('Please fix the highlighted fields.')
            return
        }

        setSubmitting(true)
        const result = await api.post(`/fest/forms/${encodeURIComponent(form.form_id)}/leader`, personPayload(values), { auth: false })
        setSubmitting(false)

        if (result.ok) {
            onRegistered(result.data)
            return
        }
        if (result.code === 'LEADER_EXISTS') {
            onLeaderExists(result.message)
            return
        }
        if (result.code === 'LEADER_EMAIL_MISMATCH') {
            setErrors((current) => ({ ...current, email_id: 'Use the email address the organisers assigned to this link.' }))
        }
        setFormError(festErrorMessage(result))
    }

    const emailHint = form.leader_email_hint
        ? `This link is reserved for ${form.leader_email_hint}. Use that email.`
        : 'Your login details will be sent here.'

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {formError && <Alert tone="danger">{formError}</Alert>}
            <PersonFields
                idPrefix="leader"
                values={values}
                errors={errors}
                onChange={handleChange}
                disabled={submitting || !form.is_accepting}
                emailHint={emailHint}
                collegeHint={form.target_college ? 'Pre-filled from this registration link.' : undefined}
            />
            <Button type="submit" size="lg" className="w-full" loading={submitting} loadingLabel="Creating your account…" disabled={!form.is_accepting}>
                Register as leader
            </Button>
            <p className="text-center text-xs text-[#9c8aa8]">
                We create your Anwesha account and email you a temporary password. You will set your own password on first login.
            </p>
        </form>
    )
}
