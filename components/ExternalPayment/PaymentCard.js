import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { Check, Clock, Copy, ExternalLink, Info } from 'lucide-react'
import { formatDateTime, formatINR } from '../../lib/fest'
import { SUPPORT_EMAIL, amountText } from '../../lib/externalPayment'
import { safeExternalUrl } from '../../lib/workshops'
import { GlassCard, Price, Sparkles } from '../Fest/festive'
import { Alert, Badge, buttonClass, cx } from '../Fest/ui'

export function CopyButton({ value, label, className }) {
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        if (!copied) return undefined
        const timer = setTimeout(() => setCopied(false), 1800)
        return () => clearTimeout(timer)
    }, [copied])

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
        } catch {
            toast.error('Could not copy. Please copy it manually.')
        }
    }

    return (
        <button type="button" onClick={copy} className={buttonClass('secondary', 'sm', cx('shrink-0', className))}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
            <span className="sr-only">{` ${label}`}</span>
        </button>
    )
}

function PayAction({ payment, held, lapsed }) {
    const url = safeExternalUrl(payment.payment_url)

    if (lapsed) {
        return (
            <Alert tone="warning" title="Your booking is no longer held">
                Do not pay now. Start again to get a fresh booking. If you already paid, submit your payment ID below and our team will sort it out.
            </Alert>
        )
    }

    if (!url) {
        return (
            <Alert tone="warning" title="The payment page is not available right now">
                Please try again in a little while, or write to <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline underline-offset-2">{SUPPORT_EMAIL}</a> with your
                Anwesha reference.
            </Alert>
        )
    }

    return (
        <div className="space-y-3">
            <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'lg', 'w-full')}>
                Open payment page
                <ExternalLink size={18} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
            </a>
            <p className="text-center text-xs text-[#a998b5]">Razorpay opens in a new tab. Keep this page open to submit your payment ID.</p>
            {held && (
                <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-amber-300">
                    <Clock size={16} aria-hidden="true" />
                    Your booking is held until {formatDateTime(held)}
                </p>
            )}
        </div>
    )
}

function HowToPay({ amount }) {
    const steps = [
        { title: 'Open the payment page', text: 'Pay on the official Razorpay page linked above.' },
        { title: `Pay exactly ${formatINR(amount)}`, text: 'A different amount delays your confirmation.' },
        { title: 'Come back and submit your payment ID', text: 'Copy the payment ID from your Razorpay receipt or email. It starts with pay_.' },
    ]

    return (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a998b5]">How it works</p>
            <ol className="mt-3 space-y-3.5">
                {steps.map((step, index) => (
                    <li key={step.title} className="flex gap-3">
                        <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[rgba(231,193,101,0.5)] text-xs font-bold text-[#e7c165]"
                            aria-hidden="true"
                        >
                            {index + 1}
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#f3ecf7]">{step.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#a998b5]">{step.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    )
}

export default function PaymentCard({ payment, held, lapsed, payable }) {
    return (
        <GlassCard as="section" aria-label="Payment details" className="overflow-hidden">
            <div className="relative isolate border-b border-[rgba(231,193,101,0.2)] bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.25),transparent_65%)] px-5 pb-6 pt-7 text-center sm:px-8 sm:pt-9">
                <Sparkles />
                <Badge tone="gold">{payment.label}</Badge>
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[#a998b5]">{payable ? 'Amount to pay' : 'Amount'}</p>
                <p className="mt-2">
                    <Price amount={payment.amount} className="text-5xl sm:text-6xl" />
                </p>
                <div className="mt-4 flex justify-center">
                    <CopyButton value={amountText(payment.amount)} label="amount" />
                </div>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
                <dl className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#a998b5]">Anwesha reference</dt>
                    <dd className="mt-1 flex items-center justify-between gap-3">
                        <span className="min-w-0 break-all font-mono text-sm font-semibold text-[#f3ecf7]">{payment.payment_id}</span>
                        <CopyButton value={payment.payment_id} label="Anwesha reference" />
                    </dd>
                </dl>

                {payment.instructions && (
                    <div className="rounded-xl border border-[rgba(212,175,78,0.3)] bg-[rgba(212,175,78,0.08)] p-4">
                        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#e7c165]">
                            <Info size={14} aria-hidden="true" />
                            Instructions from Anwesha
                        </p>
                        <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-[#f3ecf7]">{payment.instructions}</p>
                    </div>
                )}

                {payable && (
                    <>
                        <PayAction payment={payment} held={held} lapsed={lapsed} />
                        {!lapsed && <HowToPay amount={payment.amount} />}
                    </>
                )}
            </div>
        </GlassCard>
    )
}
