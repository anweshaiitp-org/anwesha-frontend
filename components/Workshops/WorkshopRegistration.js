import { useEffect, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { formatINR } from '../../lib/fest'
import { MEETING_PENDING_NOTE, YEAR_OPTIONS, modeLabel, workshopDates } from '../../lib/workshops'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { Alert, Button, ButtonLink, Checkbox, Input, Select, Spinner, cx } from '../Fest/ui'
import { ReviewLink } from '../ExternalPayment/ReviewNotice'
import ModePicker from './ModePicker'
import { EduVitaeLogoLink } from './WorkshopsHero'
import { BODY_FONT, EDUVITAE_NAME, SUBTITLE_FONT, SectionTitle, ornateButtonClass, panelClass } from './theme'

const submitLabel = ({ isAuth, total }) => {
    if (!isAuth) return 'Log in to register'
    return total > 0 ? `Submit & Pay ${formatINR(total)}` : 'Register'
}

// Underline fields like the events search bar. Only border widths, background and padding are overridden,
// so the shared invalid (red) and focus (gold) border colours from Fest/ui still apply.
const LINE_INPUT =
    "rounded-none border-x-0 border-t-0 bg-transparent px-0.5 py-2.5 text-base font-['Laila',serif] text-white placeholder:text-[#8f8798] focus:ring-0"

// Same contract as Fest/ui Field (ids for hint/error stay `${id}-hint` / `${id}-error`), restyled for this page.
function Field({ id, label, required, hint, error, children, className }) {
    return (
        <div className={cx('flex min-w-0 flex-col gap-1', className)}>
            <label htmlFor={id} className={cx(BODY_FONT, 'text-sm text-[#c9c2d0]')}>
                {label}
                {required && (
                    <span className="text-[#F2E279]" aria-hidden="true">
                        {' '}
                        *
                    </span>
                )}
            </label>
            {children}
            {error ? (
                <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-300">
                    {error}
                </p>
            ) : hint ? (
                <p id={`${id}-hint`} className="text-xs text-[#9c93a6]">
                    {hint}
                </p>
            ) : null}
        </div>
    )
}

const scrollToId = (id) => {
    const target = document.getElementById(id)
    if (!target) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function DetailsCard({ registration }) {
    const { values, errors, email, submitting, setField } = registration
    const bind = (field) => ({
        id: `ws-${field}`,
        name: field,
        value: values[field],
        onChange: (event) => setField(field, event.target.value),
        error: errors[field],
        'aria-required': true,
    })

    return (
        <div className={panelClass('p-5 sm:p-7')}>
            <h3 className={cx(SUBTITLE_FONT, 'text-2xl text-white')}>Your details</h3>
            <p className={cx(BODY_FONT, 'mt-1 text-sm text-[#c9c2d0]')}>We use these details for your registration and to reach you about your sessions.</p>
            <fieldset disabled={submitting} className="mt-6 grid min-w-0 gap-x-6 gap-y-6 sm:grid-cols-2">
                <legend className="sr-only">Participant details</legend>
                <Field id="ws-full_name" label="Full name" required error={errors.full_name} className="sm:col-span-2">
                    <Input {...bind('full_name')} className={LINE_INPUT} autoComplete="name" maxLength={100} placeholder="As on your college ID" />
                </Field>

                <Field id="ws-email" label="Email" hint="Your account email. Updates about your workshops are sent here." className="sm:col-span-2">
                    <Input
                        id="ws-email"
                        type="email"
                        value={email}
                        readOnly
                        aria-readonly="true"
                        hint="Your account email. Updates about your workshops are sent here."
                        className={cx(LINE_INPUT, 'cursor-default border-dashed text-[#c9c2d0] focus:border-[rgba(212,175,78,0.25)]')}
                        placeholder="Loading your account email…"
                    />
                </Field>

                <Field id="ws-phone_number" label="Calling number" required error={errors.phone_number}>
                    <Input {...bind('phone_number')} className={LINE_INPUT} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="10-digit mobile number" />
                </Field>

                <Field id="ws-whatsapp_number" label="WhatsApp number" required error={values.same_whatsapp ? undefined : errors.whatsapp_number}>
                    <Input
                        {...bind('whatsapp_number')}
                        value={values.same_whatsapp ? values.phone_number : values.whatsapp_number}
                        error={values.same_whatsapp ? undefined : errors.whatsapp_number}
                        disabled={values.same_whatsapp || submitting}
                        className={LINE_INPUT}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={20}
                        placeholder="10-digit WhatsApp number"
                    />
                    <div className="pt-1">
                        <Checkbox
                            id="ws-same_whatsapp"
                            checked={values.same_whatsapp}
                            onChange={(event) => setField('same_whatsapp', event.target.checked)}
                            label="Same as calling number"
                            disabled={submitting}
                        />
                    </div>
                </Field>

                <Field id="ws-college_name" label="College / University" required error={errors.college_name} className="sm:col-span-2">
                    <Input {...bind('college_name')} className={LINE_INPUT} autoComplete="organization" maxLength={150} placeholder="Your college or university" />
                </Field>

                <Field id="ws-course" label="Course / Degree pursuing" required error={errors.course}>
                    <Input {...bind('course')} className={LINE_INPUT} maxLength={100} placeholder="e.g. B.Tech CSE" />
                </Field>

                <Field id="ws-year_of_study" label="Year of college" required error={errors.year_of_study}>
                    <Select {...bind('year_of_study')} className={cx(LINE_INPUT, '[&>option]:bg-[#1a1020]')}>
                        <option value="">Select your year</option>
                        {YEAR_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </Select>
                </Field>
            </fieldset>
        </div>
    )
}

function LoginCard({ onLogin }) {
    return (
        <div className={panelClass('flex flex-col items-start gap-4 p-5 sm:p-7')}>
            <div>
                <h3 className={cx(SUBTITLE_FONT, 'text-2xl text-white')}>Log in to register</h3>
                <p className={cx(BODY_FONT, 'mt-1 max-w-lg text-sm leading-relaxed text-[#e6e2d8]')}>
                    Registration and payment use your Anwesha account, and your workshops will appear on your profile. Log in and we will bring you back here
                    with your selection intact.
                </p>
            </div>
            <Button size="lg" onClick={onLogin}>
                Log in to register
                <ArrowRight size={18} aria-hidden="true" />
            </Button>
        </div>
    )
}

function SelectedItem({ item, disabled, onPick, onRemove }) {
    const { workshop, mode } = item
    const dates = workshopDates(workshop)
    return (
        <li className="space-y-3 rounded-md border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="font-semibold leading-snug text-white">{workshop.title}</p>
                    {dates && <p className="mt-0.5 text-xs text-[#c9c2d0]">{dates}</p>}
                </div>
                <button
                    type="button"
                    onClick={() => onRemove(workshop.workshop_id)}
                    disabled={disabled}
                    aria-label={`Remove ${workshop.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#c3b5cd] transition hover:bg-white/10 hover:text-[#f3ecf7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <X size={16} aria-hidden="true" />
                </button>
            </div>
            <ModePicker
                name={`summary-mode-${workshop.workshop_id}`}
                workshop={workshop}
                value={mode}
                onChange={(next) => onPick(workshop, next)}
                disabled={disabled}
                invalid={!mode}
                compact
                legend="Mode"
                legendHidden
            />
            {!mode && <p className="text-xs text-[#F2E279]">Choose online or offline.</p>}
        </li>
    )
}

function FeedbackAlert({ registration }) {
    const { serverError, selectionError, email, liveOpenOrder } = registration
    if (!serverError && !selectionError) return null
    if (selectionError) return <Alert tone="warning">{selectionError}</Alert>
    if (serverError.reviewPaymentId) {
        return (
            <Alert tone="info" title="Your payment is being verified" action={<ReviewLink paymentId={serverError.reviewPaymentId} />}>
                {serverError.message}
            </Alert>
        )
    }
    const action =
        serverError.code === 'EMAIL_NOT_VERIFIED' ? (
            <ButtonLink href={`/send-verification${email ? `?email=${encodeURIComponent(email)}` : ''}`} variant="secondary" size="sm">
                Verify email
            </ButtonLink>
        ) : serverError.code === 'CHECKOUT_IN_PROGRESS' && liveOpenOrder ? (
            <ButtonLink href="#workshop-checkout" variant="secondary" size="sm">
                View checkout
            </ButtonLink>
        ) : null
    return (
        <Alert tone="danger" title="We could not complete your registration" action={action}>
            {serverError.message}
        </Alert>
    )
}

function Summary({ registration }) {
    const { isAuth, selections, lineItems, total, selectionLimit, submitting, pick, remove } = registration
    const priced = lineItems.filter((item) => item.mode)
    const hasOnline = lineItems.some((item) => item.mode === 'ONLINE')
    const disabled = isAuth && selections.length === 0

    return (
        <div className={panelClass('p-5 sm:p-6')}>
            <div className="flex items-baseline justify-between gap-3">
                <h3 id="ws-summary-title" className={cx(SUBTITLE_FONT, 'text-2xl text-white')}>
                    Your workshops
                </h3>
                <span className="text-sm tabular-nums text-[#c9c2d0]">
                    {selections.length}/{selectionLimit}
                </span>
            </div>

            {lineItems.length === 0 ? (
                <p className="mt-3 text-sm text-[#c9c2d0]">
                    Nothing selected yet.{' '}
                    <a href="#workshops" className="font-semibold text-[#F2E279] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]">
                        Add up to {selectionLimit} workshop{selectionLimit === 1 ? '' : 's'}
                    </a>{' '}
                    to get started.
                </p>
            ) : (
                <ul className="mt-4 space-y-3">
                    {lineItems.map((item) => (
                        <SelectedItem key={item.workshop.workshop_id} item={item} disabled={submitting} onPick={pick} onRemove={remove} />
                    ))}
                </ul>
            )}

            {lineItems.length > 0 && (
                <div className="mt-5">
                    <p className="mb-1 text-sm text-[#c9c2d0]">Order summary</p>
                    <OrderBreakdown
                        items={priced.map((item) => ({ kind: 'WORKSHOP', label: `${item.workshop.title} · ${modeLabel(item.mode)}`, amount: item.amount }))}
                        totalAmount={total}
                    />
                </div>
            )}

            {hasOnline && (
                <p className="mt-4 border-l-2 border-[#F2E279] pl-3 text-xs leading-relaxed text-[#e6e2d8]">
                    Online workshops: {MEETING_PENDING_NOTE} You will find the Join button on your profile under My Workshops.
                </p>
            )}

            {/* Ornate gold button from the home page. It resets its own margins, so spacing lives on the wrapper. */}
            <div className="mt-6 flex justify-center">
                <button
                    type="submit"
                    disabled={disabled || submitting}
                    aria-busy={submitting || undefined}
                    className={ornateButtonClass('gap-2 disabled:cursor-not-allowed disabled:opacity-50')}
                    style={{ fontSize: 20 }}
                >
                    {submitting && <Spinner />}
                    {submitting ? (total > 0 ? 'Starting payment…' : 'Registering…') : submitLabel({ isAuth, total })}
                </button>
            </div>

            <div className="mt-3 empty:hidden">
                <FeedbackAlert registration={registration} />
            </div>

            <p className="mt-3 text-xs text-[#c9c2d0]">Fees are set by Anwesha. Our server confirms the final amount before payment.</p>
        </div>
    )
}

function MobileBar({ registration, hidden }) {
    const { isAuth, selections, total, missingMode, goToLogin } = registration
    if (hidden || selections.length === 0) return null
    const onContinue = () => (isAuth ? scrollToId('register') : goToLogin())
    return (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-[rgba(231,193,101,0.3)] bg-[#1c1023]/95 px-4 py-3 shadow-[0_-12px_30px_rgba(0,0,0,0.5)] backdrop-blur-md lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="truncate text-xs text-[#c3b5cd]">
                        {selections.length} workshop{selections.length === 1 ? '' : 's'} selected
                        {missingMode ? ' · choose a mode' : ''}
                    </p>
                    <p className="text-lg font-bold tabular-nums text-[#F2E279]">{formatINR(total)}</p>
                </div>
                <Button onClick={onContinue} className="shrink-0">
                    {isAuth ? 'Continue' : 'Log in to register'}
                    <ArrowRight size={16} aria-hidden="true" />
                </Button>
            </div>
        </div>
    )
}

function PartnerNote() {
    return (
        <aside aria-label="Workshop partner" className={panelClass('flex flex-col items-center gap-5 px-6 py-8 text-center sm:flex-row sm:text-left')}>
            <EduVitaeLogoLink size="lg" className="shrink-0" />
            <div className={cx(BODY_FONT, 'min-w-0')}>
                <p className={cx(SUBTITLE_FONT, 'text-xl text-white')}>Workshops by {EDUVITAE_NAME}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#e6e2d8]">
                    The Anwesha 2027 workshops are conducted by {EDUVITAE_NAME}, a training company run by IITians and industry experts. Registration and
                    payment happen here on the Anwesha site.
                </p>
            </div>
        </aside>
    )
}

export default function WorkshopRegistration({ registration }) {
    const sectionRef = useRef(null)
    const [reached, setReached] = useState(false)
    const { isAuth, submit, goToLogin } = registration

    useEffect(() => {
        const node = sectionRef.current
        if (!node || typeof IntersectionObserver === 'undefined') return undefined
        const observer = new IntersectionObserver(([entry]) => {
            setReached(entry.isIntersecting || entry.boundingClientRect.top < 0)
        })
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    return (
        <>
            <section id="register" ref={sectionRef} aria-labelledby="register-title" className="scroll-mt-28">
                <SectionTitle id="register-title" title="Register" subtitle="Your details, your workshops, and payment" />
                <form onSubmit={submit} noValidate aria-labelledby="register-title" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                    <div className="min-w-0">{isAuth ? <DetailsCard registration={registration} /> : <LoginCard onLogin={goToLogin} />}</div>
                    <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="ws-summary-title">
                        <Summary registration={registration} />
                    </aside>
                </form>
            </section>
            <PartnerNote />
            <MobileBar registration={registration} hidden={reached} />
        </>
    )
}
