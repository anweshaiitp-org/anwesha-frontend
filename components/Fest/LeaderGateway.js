import { useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { CalendarDays, CheckCircle2, Crown, LogIn, MapPin, School } from 'lucide-react'
import { AuthContext } from '../authContext'
import { hasValidStoredToken, loginUrl } from '../../lib/api'
import { FORM_TYPE_LABEL, formatDateTime } from '../../lib/fest'
import LeaderSignupForm from './LeaderSignupForm'
import { Alert, Badge, ButtonLink, Eyebrow, LoadingBlock, PageShell, Panel } from './ui'

function FormHeader({ form }) {
    return (
        <div className="mb-8 text-center">
            <Eyebrow>Anwesha 2027 · {FORM_TYPE_LABEL[form.form_type] || 'Registration'}</Eyebrow>
            <h1 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">{form.title || form.event?.name || 'Team registration'}</h1>
            {form.description && <p className="mx-auto mt-3 max-w-2xl text-sm text-[#c3b5cd]">{form.description}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
                {form.target_college && (
                    <Badge tone="info">
                        <School size={12} aria-hidden="true" />
                        {form.target_college}
                    </Badge>
                )}
                {form.event?.name && (
                    <Badge tone="gold">
                        <CalendarDays size={12} aria-hidden="true" />
                        {form.event.name}
                        {form.event.start_time ? ` · ${formatDateTime(form.event.start_time)}` : ''}
                    </Badge>
                )}
                {form.event?.venue && (
                    <Badge tone="neutral">
                        <MapPin size={12} aria-hidden="true" />
                        {form.event.venue}
                    </Badge>
                )}
                {form.require_aadhar && <Badge tone="warning">Aadhaar required for every member</Badge>}
            </div>
        </div>
    )
}

function HowItWorks({ formType }) {
    const steps = [
        'Register yourself as the leader. We email your login details.',
        'Log in and set your own password.',
        formType === 'CONTINGENT'
            ? 'Add your members, choose passes and stays, pay, and register them for events.'
            : 'Add your members, choose passes, apply your coupon and pay.',
    ]
    return (
        <ol className="space-y-3">
            {steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm text-[#c3b5cd]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgba(212,175,78,0.15)] text-xs font-bold text-[#e7c165]">
                        {index + 1}
                    </span>
                    {step}
                </li>
            ))}
        </ol>
    )
}

export default function LeaderGateway({ form }) {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const [sessionChecked, setSessionChecked] = useState(false)
    const [hasSession, setHasSession] = useState(false)
    const [hasLeader, setHasLeader] = useState(Boolean(form.has_leader))
    const [leaderNotice, setLeaderNotice] = useState('')
    const [registered, setRegistered] = useState(null)

    const coupon = typeof router.query.coupon === 'string' ? router.query.coupon : ''
    const portalPath = `/portal/${encodeURIComponent(form.form_id)}${coupon ? `?coupon=${encodeURIComponent(coupon)}` : ''}`
    const loginHref = loginUrl(router.asPath)
    const signedIn = auth.isAuth || hasSession

    useEffect(() => {
        setHasSession(hasValidStoredToken())
        setSessionChecked(true)
    }, [])

    useEffect(() => {
        if (sessionChecked && signedIn && !registered) router.replace(portalPath)
    }, [sessionChecked, signedIn, registered, router, portalPath])

    const title = `${form.title || 'Team registration'} | Anwesha 2027`

    if (!sessionChecked || (signedIn && !registered)) {
        return (
            <PageShell width="max-w-3xl">
                <Head>
                    <title>{title}</title>
                </Head>
                <LoadingBlock label="Opening the leader portal…" />
            </PageShell>
        )
    }

    return (
        <PageShell width="max-w-3xl">
            <Head>
                <title>{title}</title>
                <meta name="description" content={`Leader registration for ${form.title || 'Anwesha 2027'}`} />
            </Head>
            <FormHeader form={form} />

            {registered ? (
                <Panel className="text-center sm:p-10">
                    <CheckCircle2 size={44} className="mx-auto text-emerald-300" aria-hidden="true" />
                    <h2 className="mt-4 text-2xl font-bold">
                        {registered.account_created ? 'Check your inbox' : 'You already have an account'}
                    </h2>
                    <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#c3b5cd]">
                        {registered.account_created
                            ? `We emailed your login details to ${registered.email_id}. Log in and set a new password to manage your team.`
                            : registered.message}
                    </p>
                    <ButtonLink href={loginUrl(`/forms/${encodeURIComponent(form.form_id)}${coupon ? `?coupon=${encodeURIComponent(coupon)}` : ''}`)} size="lg" className="mt-6">
                        <LogIn size={18} aria-hidden="true" />
                        Log in
                    </ButtonLink>
                    <p className="mt-4 text-xs text-[#9c8aa8]">Did not get the email? Check your spam folder.</p>
                </Panel>
            ) : hasLeader ? (
                <Panel className="text-center sm:p-10">
                    <Crown size={40} className="mx-auto text-[#e7c165]" aria-hidden="true" />
                    <h2 className="mt-4 text-2xl font-bold">This registration already has a leader</h2>
                    <p className="mx-auto mt-3 max-w-md text-sm text-[#c3b5cd]">
                        {leaderNotice || 'Only the team leader can manage this registration. If that is you, log in with the leader account to continue.'}
                    </p>
                    <ButtonLink href={loginHref} size="lg" className="mt-6">
                        <LogIn size={18} aria-hidden="true" />
                        Log in as leader
                    </ButtonLink>
                    <p className="mt-4 text-xs text-[#9c8aa8]">Are you a member? Your leader adds you, and you get your own login by email.</p>
                </Panel>
            ) : (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <Panel>
                        <h2 className="text-xl font-bold">Leader sign-up</h2>
                        <p className="mb-6 mt-1 text-sm text-[#c3b5cd]">
                            You will manage this registration for everyone in your {form.form_type === 'CONTINGENT' ? 'contingent' : 'group'}.
                        </p>
                        {!form.is_accepting && (
                            <Alert tone="warning" className="mb-5">
                                {form.is_expired ? 'This registration link has expired.' : 'This registration is not accepting new leaders right now.'}
                            </Alert>
                        )}
                        <LeaderSignupForm
                            form={form}
                            onRegistered={setRegistered}
                            onLeaderExists={(message) => {
                                setLeaderNotice(message)
                                setHasLeader(true)
                            }}
                        />
                    </Panel>
                    <aside className="space-y-4">
                        <Panel>
                            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#e7c165]">How it works</h2>
                            <HowItWorks formType={form.form_type} />
                        </Panel>
                        <Panel>
                            <p className="text-sm text-[#c3b5cd]">Already registered as the leader?</p>
                            <ButtonLink href={loginHref} variant="secondary" className="mt-3 w-full">
                                Log in
                            </ButtonLink>
                        </Panel>
                    </aside>
                </div>
            )}
        </PageShell>
    )
}
