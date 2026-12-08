import { useEffect, useRef, useState } from 'react'
import { ArrowRight, LogIn, ShoppingBag, Video, X } from 'lucide-react'
import { formatINR } from '../../lib/fest'
import { MEETING_PENDING_NOTE, YEAR_OPTIONS, modeLabel, workshopDates } from '../../lib/workshops'
import OrderBreakdown from '../Fest/OrderBreakdown'
import { GlassCard, SectionIntro } from '../Fest/festive'
import { Alert, Button, ButtonLink, Checkbox, Field, Input, Select } from '../Fest/ui'
import ModePicker from './ModePicker'

const submitLabel = ({ isAuth, total }) => {
    if (!isAuth) return 'Log in to register'
    return total > 0 ? `Submit & Pay ${formatINR(total)}` : 'Register'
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
        <GlassCard className="p-5 sm:p-6">
            <h3 className="font-display text-2xl text-[#f7f0fa]">Your details</h3>
            <p className="mt-1 text-sm text-[#a998b5]">We use these details for your registration and to reach you about your sessions.</p>
            <fieldset disabled={submitting} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
                <legend className="sr-only">Participant details</legend>
                <Field id="ws-full_name" label="Full name" required error={errors.full_name} className="sm:col-span-2">
                    <Input {...bind('full_name')} autoComplete="name" maxLength={100} placeholder="As on your college ID" />
                </Field>

                <Field id="ws-email" label="Email" hint="Your account email. Updates about your workshops are sent here." className="sm:col-span-2">
                    <Input
                        id="ws-email"
                        type="email"
                        value={email}
                        readOnly
                        aria-readonly="true"
                        hint="Your account email. Updates about your workshops are sent here."
                        className="cursor-default bg-[#1c1023] text-[#c3b5cd] focus:border-[rgba(212,175,78,0.25)] focus:ring-0"
                        placeholder="Loading your account email…"
                    />
                </Field>

                <Field id="ws-phone_number" label="Calling number" required error={errors.phone_number}>
                    <Input {...bind('phone_number')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="10-digit mobile number" />
                </Field>

                <Field id="ws-whatsapp_number" label="WhatsApp number" required error={values.same_whatsapp ? undefined : errors.whatsapp_number}>
                    <Input
                        {...bind('whatsapp_number')}
                        value={values.same_whatsapp ? values.phone_number : values.whatsapp_number}
                        error={values.same_whatsapp ? undefined : errors.whatsapp_number}
                        disabled={values.same_whatsapp || submitting}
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
                    <Input {...bind('college_name')} autoComplete="organization" maxLength={150} placeholder="Your college or university" />
                </Field>

                <Field id="ws-course" label="Course / Degree pursuing" required error={errors.course}>
                    <Input {...bind('course')} maxLength={100} placeholder="e.g. B.Tech CSE" />
                </Field>

                <Field id="ws-year_of_study" label="Year of college" required error={errors.year_of_study}>
                    <Select {...bind('year_of_study')}>
                        <option value="">Select your year</option>
                        {YEAR_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </Select>
                </Field>
            </fieldset>
        </GlassCard>
    )
}

function LoginCard({ onLogin }) {
    return (
        <GlassCard className="flex flex-col items-start gap-4 p-5 sm:p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023]" aria-hidden="true">
                <LogIn size={22} />
            </span>
            <div>
                <h3 className="font-display text-2xl text-[#f7f0fa]">Log in to register</h3>
                <p className="mt-1 max-w-lg text-sm leading-relaxed text-[#c3b5cd]">
                    Registration and payment use your Anwesha account, and your workshops will appear on your profile. Log in and we will bring you back here
                    with your selection intact.
                </p>
            </div>
            <Button size="lg" onClick={onLogin}>
                Log in to register
                <ArrowRight size={18} aria-hidden="true" />
            </Button>
        </GlassCard>
    )
}

function SelectedItem({ item, disabled, onPick, onRemove }) {
    const { workshop, mode } = item
    const dates = workshopDates(workshop)
    return (
        <li className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="font-semibold leading-snug text-[#f3ecf7]">{workshop.title}</p>
                    {dates && <p className="mt-0.5 text-xs text-[#a998b5]">{dates}</p>}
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
            {!mode && <p className="text-xs text-amber-200">Choose online or offline.</p>}
        </li>
    )
}

function FeedbackAlert({ registration }) {
    const { serverError, selectionError, email, liveOpenOrder } = registration
    if (!serverError && !selectionError) return null
    if (selectionError) return <Alert tone="warning">{selectionError}</Alert>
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
        <GlassCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <h3 id="ws-summary-title" className="flex items-center gap-2 font-display text-2xl text-[#f7f0fa]">
                    <ShoppingBag size={20} className="text-[#e7c165]" aria-hidden="true" />
                    Your workshops
                </h3>
                <span className="text-xs font-semibold tabular-nums text-[#a998b5]">
                    {selections.length}/{selectionLimit}
                </span>
            </div>

            {lineItems.length === 0 ? (
                <p className="mt-3 text-sm text-[#a998b5]">
                    Nothing selected yet.{' '}
                    <a href="#workshops" className="font-semibold text-[#e7c165] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]">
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
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a998b5]">Order summary</p>
                    <OrderBreakdown
                        items={priced.map((item) => ({ kind: 'WORKSHOP', label: `${item.workshop.title} · ${modeLabel(item.mode)}`, amount: item.amount }))}
                        totalAmount={total}
                    />
                </div>
            )}

            {hasOnline && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2.5 text-xs leading-relaxed text-sky-100">
                    <Video size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                        Online workshops: {MEETING_PENDING_NOTE} You will find the Join button on your profile under My Workshops.
                    </span>
                </p>
            )}

            <Button
                type="submit"
                size="lg"
                className="mt-5 w-full"
                loading={submitting}
                loadingLabel={total > 0 ? 'Starting payment…' : 'Registering…'}
                disabled={disabled}
            >
                {submitLabel({ isAuth, total })}
            </Button>

            <div className="mt-3 empty:hidden">
                <FeedbackAlert registration={registration} />
            </div>

            <p className="mt-3 text-xs text-[#a998b5]">Fees are set by Anwesha. Our server confirms the final amount before payment.</p>
        </GlassCard>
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
                <SectionIntro
                    id="register-title"
                    eyebrow="Step 2"
                    title="Register"
                    description="Fill in your details, review your workshops and complete the payment. Your registration is confirmed as soon as the payment goes through."
                />
                <form onSubmit={submit} noValidate aria-labelledby="register-title" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                    <div className="min-w-0">{isAuth ? <DetailsCard registration={registration} /> : <LoginCard onLogin={goToLogin} />}</div>
                    <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="ws-summary-title">
                        <Summary registration={registration} />
                    </aside>
                </form>
            </section>
            <MobileBar registration={registration} hidden={reached} />
        </>
    )
}
