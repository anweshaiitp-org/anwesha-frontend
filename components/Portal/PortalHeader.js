import { CalendarDays, Crown, School, ShieldCheck } from 'lucide-react'
import { FORM_TYPE_LABEL, formatDateTime, formatINR } from '../../lib/fest'
import { Badge, Panel } from '../Fest/ui'

export default function PortalHeader({ form, event }) {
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
                {form.require_aadhar && <Badge tone="warning">Aadhaar required</Badge>}
                {form.coupons_enabled && <Badge tone="neutral">Coupons accepted</Badge>}
                {form.expires_at && <Badge tone="neutral">Closes {formatDateTime(form.expires_at)}</Badge>}
            </div>

            <Panel className="flex items-start gap-3 border-[rgba(212,175,78,0.35)] bg-[rgba(212,175,78,0.06)] py-4 sm:py-4">
                <Crown size={20} className="mt-0.5 shrink-0 text-[#e7c165]" aria-hidden="true" />
                <div className="text-sm">
                    <p className="font-semibold text-[#f3ecf7]">Leader controls</p>
                    <p className="text-[#c3b5cd]">
                        Only you, the {form.form_type === 'CONTINGENT' ? 'contingent leader' : 'group leader'}, can see and change this page. Members get their own login by email and only see their own pass and events in their profile.
                    </p>
                </div>
                <ShieldCheck size={18} className="ml-auto hidden shrink-0 text-emerald-300 sm:block" aria-hidden="true" />
            </Panel>
        </header>
    )
}
