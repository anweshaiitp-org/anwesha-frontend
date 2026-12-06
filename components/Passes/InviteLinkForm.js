import { useState } from 'react'
import { useRouter } from 'next/router'
import { ArrowRight } from 'lucide-react'
import { Button, Field, Input } from '../Fest/ui'

const FORM_ID = /^FORM-[A-Z0-9]{4,}$/i
const PATH_ID = /\/(?:forms|portal)\/([A-Za-z0-9_-]{3,64})/i

export const parseInvite = (value, origin = 'https://anwesha.iitp.ac.in') => {
    const raw = String(value || '').trim()
    if (!raw) return null
    if (FORM_ID.test(raw)) return { formId: raw.toUpperCase(), search: '' }
    let url
    try {
        url = new URL(raw, origin)
    } catch {
        return null
    }
    const match = url.pathname.match(PATH_ID)
    if (!match) return null
    const coupon = url.searchParams.get('coupon')
    return { formId: match[1], search: coupon ? `?coupon=${encodeURIComponent(coupon)}` : '' }
}

export default function InviteLinkForm() {
    const router = useRouter()
    const [value, setValue] = useState('')
    const [error, setError] = useState('')

    const submit = (event) => {
        event.preventDefault()
        const parsed = parseInvite(value, window.location.origin)
        if (!parsed) {
            setError('Paste the full invite link, or a form ID like FORM-1A2B3C4D.')
            return
        }
        router.push(`/forms/${encodeURIComponent(parsed.formId)}${parsed.search}`)
    }

    return (
        <form onSubmit={submit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field id="invite-link" label="Invite link or form ID" error={error} hint="For example FORM-1A2B3C4D" className="flex-1">
                <Input
                    id="invite-link"
                    value={value}
                    onChange={(event) => {
                        setValue(event.target.value)
                        if (error) setError('')
                    }}
                    placeholder="https://anwesha.iitp.ac.in/forms/…"
                    autoComplete="off"
                    spellCheck={false}
                    error={error}
                    hint="For example FORM-1A2B3C4D"
                />
            </Field>
            <Button type="submit" className="sm:mt-[1.6rem]">
                Open link
                <ArrowRight size={16} aria-hidden="true" />
            </Button>
        </form>
    )
}
