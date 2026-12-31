import { useEffect, useMemo, useRef, useState } from 'react'
import { Tag } from 'lucide-react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { festErrorMessage, formatDateTime, formatINR, passName, stayName } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import ConfirmDialog from '../Fest/ConfirmDialog'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { Alert, Button, Field, Input, Panel, SectionHeading, Spinner } from '../Fest/ui'
import { missingDocuments } from '../Fest/documents'
import MemberPicker from './MemberPicker'
import OrdersList from './OrdersList'

const MAX_CHECKOUT = 60

const describeMember = (member) =>
    [passName(member.pass_tier), member.accommodation_variant ? stayName(member.accommodation_variant) : null, missingDocuments(member).length > 0 ? `${missingDocuments(member).join(' and ')} missing` : null]
        .filter(Boolean)
        .join(' · ')

function QuotePanel({ loading, quote, error }) {
    if (loading && !quote) {
        return (
            <p role="status" className="flex items-center gap-2 text-sm text-[#c3b5cd]">
                <Spinner />
                Calculating total…
            </p>
        )
    }
    if (error) return <Alert tone="danger">{error}</Alert>
    if (!quote) return <p className="text-sm text-[#9c8aa8]">Select members to see the total.</p>
    return (
        <div className={loading ? 'opacity-60 transition' : 'transition'} aria-busy={loading || undefined}>
            <OrderBreakdown
                items={quote.items}
                grossAmount={quote.gross_amount}
                discountAmount={quote.discount_amount}
                totalAmount={quote.total_amount}
                couponCode={quote.coupon_code}
                maxItems={8}
            />
        </div>
    )
}

export default function CheckoutTab({ formId, form, members, orders, initialCoupon, reload, onGoToMembers }) {
    const drafts = useMemo(
        () => members.filter((member) => member.status === 'DRAFT'),
        [members]
    )
    const [selected, setSelected] = useState([])
    const [couponInput, setCouponInput] = useState(form.coupons_enabled ? initialCoupon || '' : '')
    const [coupon, setCoupon] = useState(form.coupons_enabled ? (initialCoupon || '').trim() : '')
    const [couponError, setCouponError] = useState('')
    const [quote, setQuote] = useState(null)
    const [quoteLoading, setQuoteLoading] = useState(false)
    const [quoteError, setQuoteError] = useState('')
    const [quoteCode, setQuoteCode] = useState('')
    const [submitting, setSubmitting] = useState('')
    const [checkoutError, setCheckoutError] = useState('')
    const [confirmLater, setConfirmLater] = useState(false)
    const requestRef = useRef(0)

    useEffect(() => {
        const valid = new Set(drafts.map((member) => member.member_id))
        setSelected((current) => {
            const next = current.filter((id) => valid.has(id))
            return next.length === current.length ? current : next
        })
    }, [drafts])

    useEffect(() => {
        if (selected.length === 0) {
            setQuote(null)
            setQuoteError('')
            setQuoteLoading(false)
            return undefined
        }
        const requestId = requestRef.current + 1
        requestRef.current = requestId
        setQuoteLoading(true)
        const timer = setTimeout(async () => {
            const result = await api.post(`/portal/${encodeURIComponent(formId)}/quote`, {
                member_ids: selected,
                coupon_code: coupon || undefined,
            })
            if (requestRef.current !== requestId) return
            setQuoteLoading(false)
            if (result.ok) {
                setQuote({ ...result.data.quote, coupon_code: result.data.coupon_code })
                setQuoteError('')
                setQuoteCode('')
                return
            }
            if (result.code && result.code.startsWith('COUPON_')) {
                setCouponError(festErrorMessage(result))
                setCoupon('')
                return
            }
            setQuote(null)
            setQuoteCode(result.code || '')
            setQuoteError(festErrorMessage(result))
            if (result.code === 'MEMBERS_CHANGED') reload()
        }, 400)
        return () => clearTimeout(timer)
    }, [formId, selected, coupon, reload])

    const applyCoupon = (event) => {
        event.preventDefault()
        setCouponError('')
        const code = couponInput.trim()
        if (!code) {
            setCoupon('')
            return
        }
        if (selected.length === 0) {
            setCouponError('Select members first, then apply the coupon.')
            return
        }
        setCoupon(code)
    }

    const handleCheckoutError = (result) => {
        if (result.code && result.code.startsWith('COUPON_')) {
            setCouponError(festErrorMessage(result))
            setCoupon('')
        }
        if (['MEMBERS_CHANGED', 'PASS_EXISTS', 'ROOMS_FULL', 'FORM_CLOSED'].includes(result.code)) reload()
        setCheckoutError(festErrorMessage(result))
    }

    const checkout = async (payLater) => {
        if (submitting || selected.length === 0) return
        setCheckoutError('')
        setSubmitting(payLater ? 'later' : 'now')
        const result = await api.post(`/portal/${encodeURIComponent(formId)}/checkout`, {
            member_ids: selected,
            coupon_code: coupon || undefined,
            pay_later: payLater || undefined,
        })
        if (!result.ok) {
            setSubmitting('')
            setConfirmLater(false)
            handleCheckoutError(result)
            return
        }

        const { order, payment_required: paymentRequired } = result.data
        setSelected([])
        setConfirmLater(false)
        reload()

        if (paymentRequired) {
            const payment = await payForOrder(order.order_id)
            setSubmitting('')
            if (!payment.ok) setCheckoutError(`${payment.message} Your checkout is saved below, you can pay for it from the orders list.`)
            return
        }

        setSubmitting('')
        if (order.status === 'PAY_LATER') {
            toast.success(`${order.member_ids.length} member(s) registered. Pay ${formatINR(order.total_amount)} before the due date.`)
        } else {
            toast.success(`${order.member_ids.length} member(s) registered. Each member gets their login details by email.`)
        }
    }

    const total = quote ? Number(quote.total_amount) : null
    const blocked = !form.is_open || selected.length === 0 || quoteLoading || Boolean(quoteError) || !quote
    const payLabel = form.is_prepaid || total === 0 ? 'Confirm registration' : `Pay ${total !== null ? formatINR(total) : ''} now`

    return (
        <div className="space-y-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <Panel>
                    <SectionHeading
                        title="Select members to check out"
                        description={`Only draft members can be checked out, up to ${MAX_CHECKOUT} at a time.`}
                    />
                    <MemberPicker
                        idPrefix="checkout"
                        members={drafts}
                        selected={selected}
                        onChange={(next) => {
                            setCheckoutError('')
                            setSelected(next)
                        }}
                        max={MAX_CHECKOUT}
                        describe={describeMember}
                        disabled={Boolean(submitting)}
                        emptyText="No draft members. Add members in the Members tab first."
                    />
                </Panel>

                <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
                    <Panel>
                        <h3 className="mb-3 text-base font-bold">Order summary</h3>
                        {form.coupons_enabled && (
                            <form onSubmit={applyCoupon} className="mb-4">
                                <Field id="coupon-code" label="Coupon code" error={couponError}>
                                    <div className="flex gap-2">
                                        <Input
                                            id="coupon-code"
                                            value={couponInput}
                                            onChange={(event) => {
                                                setCouponInput(event.target.value.toUpperCase())
                                                setCouponError('')
                                            }}
                                            placeholder="Enter coupon"
                                            autoComplete="off"
                                            error={couponError}
                                            className="font-mono uppercase"
                                        />
                                        <Button type="submit" variant="secondary" disabled={Boolean(submitting)}>
                                            Apply
                                        </Button>
                                    </div>
                                </Field>
                                {coupon && !couponError && (
                                    <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                                        <Tag size={13} aria-hidden="true" />
                                        {coupon} will be applied
                                        <button
                                            type="button"
                                            className="ml-auto text-[#c3b5cd] underline-offset-2 hover:underline"
                                            onClick={() => {
                                                setCoupon('')
                                                setCouponInput('')
                                            }}
                                        >
                                            Remove
                                        </button>
                                    </p>
                                )}
                            </form>
                        )}

                        <QuotePanel loading={quoteLoading} quote={quote} error={quoteError} />
                        {['AADHAR_REQUIRED', 'COLLEGE_ID_REQUIRED'].includes(quoteCode) && (
                            <Button variant="secondary" size="sm" className="mt-3" onClick={onGoToMembers}>
                                Upload documents in Members
                            </Button>
                        )}

                        {checkoutError && (
                            <Alert tone="danger" className="mt-4">
                                {checkoutError}
                            </Alert>
                        )}
                        {!form.is_open && (
                            <Alert tone="warning" className="mt-4">
                                This registration is closed.
                            </Alert>
                        )}

                        <div className="mt-5 space-y-3">
                            <Button size="lg" className="w-full" onClick={() => checkout(false)} disabled={blocked || Boolean(submitting)} loading={submitting === 'now'} loadingLabel="Starting checkout…">
                                {payLabel}
                            </Button>
                            {form.allow_pay_later && !form.is_prepaid && total !== 0 && (
                                <Button variant="secondary" className="w-full" onClick={() => setConfirmLater(true)} disabled={blocked || Boolean(submitting)}>
                                    Register now, pay later
                                </Button>
                            )}
                        </div>
                        {form.is_prepaid && <p className="mt-3 text-xs text-[#9c8aa8]">This registration is prepaid. No online payment is needed.</p>}
                        {form.allow_pay_later && form.payment_due_at && !form.is_prepaid && (
                            <p className="mt-3 text-xs text-[#9c8aa8]">Pay-later registrations must be paid by {formatDateTime(form.payment_due_at)}.</p>
                        )}
                    </Panel>
                </aside>
            </div>

            <section aria-labelledby="orders-title">
                <SectionHeading id="orders-title" title="Orders" description="Every checkout for this registration, newest first." />
                <OrdersList formId={formId} orders={orders} dueAt={form.payment_due_at} reload={reload} />
            </section>

            <ConfirmDialog
                open={confirmLater}
                title="Register now and pay later?"
                confirmLabel="Register members"
                tone="primary"
                busy={submitting === 'later'}
                onConfirm={() => checkout(true)}
                onCancel={() => setConfirmLater(false)}
            >
                <p>
                    {selected.length} member(s) will be registered right away and get their login details. Their passes are marked pay later and work at the
                    gate on their valid days. Your college settles {total !== null ? formatINR(total) : 'the total'} with the fest team.
                </p>
                {form.payment_due_at && <p className="mt-2 font-semibold text-[#f3ecf7]">Payment due by {formatDateTime(form.payment_due_at)}.</p>}
            </ConfirmDialog>
        </div>
    )
}
