import { useState } from 'react'
import { OFFLINE_TYPES, PLATFORMS, submitOfflineProof, submitSocialProof, submitSponsorLead } from '../../lib/campusAmbassador'
import { Alert, Button, Field, Input, Panel, SectionHeading, Select, cx } from '../Fest/ui'

const KINDS = [
    { id: 'social', label: 'Social media post' },
    { id: 'offline', label: 'Offline publicity' },
    { id: 'sponsor', label: 'Sponsor lead' },
]

const isUrl = (value) => {
    try {
        const url = new URL(value.trim())
        return url.protocol === 'https:' || url.protocol === 'http:'
    } catch {
        return false
    }
}

const COUNT_FIELDS = ['views', 'likes', 'comments', 'shares', 'saves']
const emptySocial = { platform: PLATFORMS[0].value, proof_url: '', views: '', likes: '', comments: '', shares: '', saves: '' }
const emptyOffline = { activity_type: OFFLINE_TYPES[0].value, proof_url: '' }
const emptySponsor = { sponsor_name: '', contact_person: '', contact_email: '', contact_phone: '' }

export default function SubmitWork({ onSubmitted }) {
    const [kind, setKind] = useState('social')
    const [social, setSocial] = useState(emptySocial)
    const [offline, setOffline] = useState(emptyOffline)
    const [sponsor, setSponsor] = useState(emptySponsor)
    const [errors, setErrors] = useState({})
    const [result, setResult] = useState(null)
    const [submitting, setSubmitting] = useState(false)

    const switchKind = (next) => {
        setKind(next)
        setErrors({})
        setResult(null)
    }

    const validate = () => {
        const next = {}
        if (kind === 'social') {
            if (!isUrl(social.proof_url)) next.proof_url = 'Paste the full link to your post (https://…)'
            COUNT_FIELDS.forEach((f) => {
                const v = social[f]
                if (v !== '' && !(Number.isInteger(Number(v)) && Number(v) >= 0)) next[f] = 'Whole number'
            })
        } else if (kind === 'offline') {
            if (!isUrl(offline.proof_url)) next.proof_url = 'Paste a link to the photos (Google Drive, Photos, etc.)'
        } else {
            if (!sponsor.sponsor_name.trim()) next.sponsor_name = 'Enter the company or brand name'
            if (!sponsor.contact_person.trim()) next.contact_person = 'Enter who we should talk to'
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sponsor.contact_email.trim())) next.contact_email = 'Enter a valid email'
            if (!/^\+?[0-9][0-9\s-]{6,18}$/.test(sponsor.contact_phone.trim())) next.contact_phone = 'Enter a valid phone number'
        }
        setErrors(next)
        return Object.keys(next).length === 0
    }

    const submit = async (event) => {
        event.preventDefault()
        setResult(null)
        if (!validate()) return
        setSubmitting(true)
        let res
        if (kind === 'social') {
            const payload = { platform: social.platform, proof_url: social.proof_url.trim() }
            COUNT_FIELDS.forEach((f) => {
                if (social[f] !== '') payload[f] = Number(social[f])
            })
            res = await submitSocialProof(payload)
            if (res.ok) setSocial(emptySocial)
        } else if (kind === 'offline') {
            res = await submitOfflineProof({ activity_type: offline.activity_type, proof_url: offline.proof_url.trim() })
            if (res.ok) setOffline(emptyOffline)
        } else {
            res = await submitSponsorLead({
                sponsor_name: sponsor.sponsor_name.trim(),
                contact_person: sponsor.contact_person.trim(),
                contact_email: sponsor.contact_email.trim(),
                contact_phone: sponsor.contact_phone.trim(),
            })
            if (res.ok) setSponsor(emptySponsor)
        }
        setSubmitting(false)
        setResult(res.ok ? { tone: 'success', text: res.data?.message || 'Submitted. We will review it soon.' } : { tone: 'danger', text: res.message })
        if (res.ok) onSubmitted?.()
    }

    return (
        <Panel>
            <SectionHeading title="Submit your work" description="Send proof of what you have done. Our team reviews it and awards points." />
            <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Submission type">
                {KINDS.map((k) => (
                    <button
                        key={k.id}
                        type="button"
                        role="tab"
                        aria-selected={kind === k.id}
                        onClick={() => switchKind(k.id)}
                        className={cx(
                            'rounded-xl px-4 py-2 text-sm font-semibold transition',
                            kind === k.id ? 'bg-[#e7c165] text-[#1c1023]' : 'border border-[rgba(212,175,78,0.3)] text-[#c3b5cd] hover:bg-white/5'
                        )}
                    >
                        {k.label}
                    </button>
                ))}
            </div>

            <form onSubmit={submit} noValidate className="space-y-4">
                {kind === 'social' && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                            <Field id="ca-platform" label="Platform" required>
                                <Select id="ca-platform" value={social.platform} onChange={(e) => setSocial({ ...social, platform: e.target.value })}>
                                    {PLATFORMS.map((p) => (
                                        <option key={p.value} value={p.value}>
                                            {p.label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field id="ca-social-url" label="Link to the post" required error={errors.proof_url}>
                                <Input
                                    id="ca-social-url"
                                    type="url"
                                    inputMode="url"
                                    placeholder="https://www.instagram.com/reel/…"
                                    value={social.proof_url}
                                    onChange={(e) => setSocial({ ...social, proof_url: e.target.value })}
                                    error={errors.proof_url}
                                />
                            </Field>
                        </div>
                        <div>
                            <p className="mb-2 text-xs text-[#9c8aa8]">Current numbers on the post (optional, the reviewer checks them before awarding points):</p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                                {COUNT_FIELDS.map((f) => (
                                    <Field key={f} id={`ca-${f}`} label={f} error={errors[f]}>
                                        <Input
                                            id={`ca-${f}`}
                                            type="number"
                                            min={0}
                                            step={1}
                                            inputMode="numeric"
                                            value={social[f]}
                                            onChange={(e) => setSocial({ ...social, [f]: e.target.value })}
                                            error={errors[f]}
                                        />
                                    </Field>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {kind === 'offline' && (
                    <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
                        <Field id="ca-activity" label="What did you do?" required>
                            <Select id="ca-activity" value={offline.activity_type} onChange={(e) => setOffline({ ...offline, activity_type: e.target.value })}>
                                {OFFLINE_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field id="ca-offline-url" label="Link to photos" required error={errors.proof_url} hint="Make sure the link is viewable by anyone with it.">
                            <Input
                                id="ca-offline-url"
                                type="url"
                                inputMode="url"
                                placeholder="https://drive.google.com/…"
                                value={offline.proof_url}
                                onChange={(e) => setOffline({ ...offline, proof_url: e.target.value })}
                                error={errors.proof_url}
                                hint="Make sure the link is viewable by anyone with it."
                            />
                        </Field>
                    </div>
                )}

                {kind === 'sponsor' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {[
                            ['sponsor_name', 'Company / brand', 'text', 'organization'],
                            ['contact_person', 'Contact person', 'text', 'name'],
                            ['contact_email', 'Contact email', 'email', 'email'],
                            ['contact_phone', 'Contact phone', 'tel', 'tel'],
                        ].map(([key, label, type, autoComplete]) => (
                            <Field key={key} id={`ca-${key}`} label={label} required error={errors[key]}>
                                <Input
                                    id={`ca-${key}`}
                                    type={type}
                                    autoComplete={autoComplete}
                                    value={sponsor[key]}
                                    onChange={(e) => setSponsor({ ...sponsor, [key]: e.target.value })}
                                    error={errors[key]}
                                />
                            </Field>
                        ))}
                        <p className="text-xs text-[#9c8aa8] sm:col-span-2">
                            Only share contacts who expect to hear from us. You get 20 points now, and more as the lead progresses.
                        </p>
                    </div>
                )}

                {result && <Alert tone={result.tone}>{result.text}</Alert>}

                <Button type="submit" loading={submitting} loadingLabel="Submitting…">
                    Submit
                </Button>
            </form>
        </Panel>
    )
}
