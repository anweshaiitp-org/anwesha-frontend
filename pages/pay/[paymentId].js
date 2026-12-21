import { useContext, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { AuthContext } from '../../components/authContext'
import PaymentCard from '../../components/ExternalPayment/PaymentCard'
import ProofForm from '../../components/ExternalPayment/ProofForm'
import { ClosedPanel, PaidPanel, RejectedPanel, VerificationPanel } from '../../components/ExternalPayment/StatusPanels'
import useNow from '../../components/Fest/useNow'
import { ButtonLink, ErrorBlock, Eyebrow, LoadingBlock, PageShell } from '../../components/Fest/ui'
import { loginUrl } from '../../lib/api'
import { holdUntil, isBookingLapsed } from '../../lib/externalPayment'
import useExternalPayment from '../../lib/useExternalPayment'

const HEADINGS = {
    awaiting: {
        title: 'Complete your payment',
        text: 'Pay on the secure Razorpay page, then submit your payment ID here so our team can confirm it.',
    },
    rejected: {
        title: 'Payment needs attention',
        text: 'Our team could not match your payment details. See the reason below and submit them again.',
    },
    submitted: {
        title: 'Payment under verification',
        text: 'We have your payment details and are matching them with Razorpay.',
    },
    paid: {
        title: 'Payment confirmed',
        text: 'Your payment has been verified by the Anwesha team.',
    },
    closed: {
        title: 'Payment closed',
        text: 'This payment can no longer be completed.',
    },
}

const scrollToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
}

function PageHeader({ stage }) {
    const heading = HEADINGS[stage]
    return (
        <header className="mb-8 text-center sm:mb-10">
            <Eyebrow>Anwesha 2027 · Payment</Eyebrow>
            <h1 className="mt-4 font-display text-3xl leading-tight text-[#f7f0fa] motion-safe:animate-rise-in sm:text-5xl">{heading.title}</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#c3b5cd] sm:text-base">{heading.text}</p>
        </header>
    )
}

export default function ExternalPaymentPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const paymentId = typeof router.query.paymentId === 'string' ? router.query.paymentId : ''
    const ready = router.isReady && Boolean(auth?.isAuth) && !auth?.mustChangePassword
    const { payment, booking, error, loading, stage, reload, apply, retry } = useExternalPayment(paymentId, ready)
    const [editing, setEditing] = useState(false)
    const routerRef = useRef(router)
    routerRef.current = router

    const payable = stage === 'awaiting' || stage === 'rejected'
    const held = holdUntil(booking)
    const now = useNow(30000, payable && Boolean(held))
    const lapsed = payable && isBookingLapsed(booking, now)

    useEffect(() => {
        if (error?.status === 401) routerRef.current.replace(loginUrl(routerRef.current.asPath))
    }, [error])

    useEffect(() => {
        if (stage !== 'submitted') setEditing(false)
    }, [stage])

    const handleSubmitted = (data) => {
        apply(data)
        setEditing(false)
        toast.success('Payment details submitted. We will verify them shortly.')
        scrollToTop()
    }

    let content
    if (error?.status === 404) {
        content = (
            <ErrorBlock
                title="Payment not found"
                message="We could not find this payment on your account. Make sure you are logged in with the account you used to start it."
                action={<ButtonLink href="/profile" variant="ghost">Go to my profile</ButtonLink>}
            />
        )
    } else if (error && error.status !== 401) {
        content = <ErrorBlock title="Could not load this payment" message={error.message} onRetry={retry} />
    } else if (loading || !payment) {
        content = <LoadingBlock label="Loading your payment…" />
    } else {
        content = (
            <>
                <PageHeader stage={stage} />
                <div className="space-y-6">
                    {stage === 'paid' && <PaidPanel payment={payment} booking={booking} />}
                    {stage === 'closed' && <ClosedPanel payment={payment} />}
                    {stage === 'submitted' && <VerificationPanel payment={payment} held={held} editing={editing} onEdit={() => setEditing(true)} />}
                    {stage === 'submitted' && editing && (
                        <ProofForm payment={payment} correcting focusOnMount onSubmitted={handleSubmitted} onCancel={() => setEditing(false)} onStale={reload} />
                    )}
                    {stage === 'rejected' && <RejectedPanel payment={payment} />}
                    {(payable || stage === 'submitted') && <PaymentCard payment={payment} held={held} lapsed={lapsed} payable={payable} />}
                    {payable && <ProofForm payment={payment} correcting={stage === 'rejected'} onSubmitted={handleSubmitted} onStale={reload} />}
                </div>
            </>
        )
    }

    return (
        <>
            <Head>
                <title>Payment | Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <PageShell width="max-w-2xl">{content}</PageShell>
        </>
    )
}
