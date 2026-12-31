import { useState } from 'react'
import { CalendarDays, Check, Copy, Crown, School, ShieldCheck } from 'lucide-react'
import { FORM_TYPE_LABEL, formatDateTime, formatINR } from '../../lib/fest'
import { Badge, Button, Panel } from '../Fest/ui'

export default function PortalHeader({ form, event }) {
    const [copied, setCopied] = useState(false)

    const copyJoinLink = async () => {
        const url = `${window.location.origin}/forms/${encodeURIComponent(form.form_id)}`
        try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            // Clipboard may be blocked in insecure contexts
        }
    }
    return (
        <header className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#e7c165]">{FORM_TYPE_LABEL[form.form_type] || 'Registration'} · Leader portal</p>
                    <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">{form.title}</h1>
                    {form.description && <p className="mt-2 max-w-3xl text-sm text-[#c3b5cd]">{form.description}</p>}
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <Badge tone={form.is_open ? 'success' : 'muted'}>{form.is_open ? 'Open' : 'Closed'}</Badge>
                {form.target_college && (
                    <Badge tone="info">
                        <School size={12} aria-hidden="true" />
                        {form.target_college}
                    </Badge>
                )}
                {event && (
                    <Badge tone="gold">
                        <CalendarDays size={12} aria-hidden="true" />
                        {event.name}
                        {form.event_fee_per_member ? ` · ${formatINR(form.event_fee_per_member)} per member` : ''}
                    </Badge>
                )}
                {form.is_prepaid && <Badge tone="success">Prepaid</Badge>}
                {form.allow_pay_later && <Badge tone="info">Pay later allowed{form.payment_due_at ? ` until ${formatDateTime(form.payment_due_at)}` : ''}</Badge>}
                {form.require_aadhar && <Badge tone="warning">Aadhaar and college ID required</Badge>}
                {form.coupons_enabled && <Badge tone="neutral">Coupons accepted</Badge>}
                {form.expires_at && <Badge tone="neutral">Closes {formatDateTime(form.expires_at)}</Badge>}
            </div>

            <Panel className="flex flex-col gap-3 border-[rgba(212,175,78,0.35)] bg-[rgba(212,175,78,0.06)] py-4 sm:flex-row sm:items-center sm:py-4">
                <div className="flex flex-1 items-start gap-3">
                    <Crown size={20} className="mt-0.5 shrink-0 text-[#e7c165]" aria-hidden="true" />
                    <div className="text-sm">
                        <p className="font-semibold text-[#f3ecf7]">Leader controls</p>
                        <p className="text-[#c3b5cd]">
                            Only you, the {form.form_type === 'CONTINGENT' ? 'contingent leader' : 'group leader'}, can manage members, select who checks out, and register for events. Share the form link so members can submit their own details and documents into your draft list.
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={copyJoinLink}>
                        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        {copied ? 'Link copied' : 'Copy member join link'}
                    </Button>
                    <ShieldCheck size={18} className="hidden text-emerald-300 sm:block" aria-hidden="true" />
                </div>
            </Panel>
        </header>
    )
}
