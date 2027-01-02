import { useContext, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { toast } from 'react-toastify'
import { AuthContext } from '../../components/authContext'
import PaymentCard from '../../components/ExternalPayment/PaymentCard'
import ProofForm from '../../components/ExternalPayment/ProofForm'
import { ClosedPanel, PaidPanel, RejectedPanel, VerificationPanel } from '../../components/ExternalPayment/StatusPanels'
import useNow from '../../components/Fest/useNow'
import { ButtonLink, ErrorBlock, LoadingBlock } from '../../components/Fest/ui'
import { AuthLayout } from '../../components/UserRegister-Login/AuthShell'
import { loginUrl } from '../../lib/api'
import { guestPayerToken } from '../../lib/guestBooking'
import { holdUntil, isBookingLapsed } from '../../lib/externalPayment'
import useExternalPayment from '../../lib/useExternalPayment'
import editorialStyles from '../../styles/fest-editorial.module.css'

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
        text: 'Your payment has been verified by our team.',
    },
    closed: {
        title: 'Payment closed',
        text: 'This payment can no longer be completed.',
    },
}

const STAGE_PROGRESS = {
    awaiting: 0.38,
    rejected: 0.3,
    submitted: 0.72,
    paid: 1,
    closed: 0.2,
}

const scrollToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
}

export default function ExternalPaymentPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const paymentId = typeof router.query.paymentId === 'string' ? router.query.paymentId : ''
    const ready = router.isReady && (auth?.isAuth ? !auth.mustChangePassword : Boolean(guestPayerToken()))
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

    let heroTitle = 'Payment Portal'
    let heroSubtitle = 'Loading your payment details…'
    let progress = 0.2

    let content
    if (error?.status === 404) {
        heroTitle = 'Payment not found'
        heroSubtitle = 'We could not find this payment on your account.'
        progress = 0.15
        content = (
            <ErrorBlock
                title="Payment not found"
                message="We could not find this payment on your account. Make sure you are logged in with the account you used to start it."
                action={<ButtonLink href="/profile" variant="ghost">Go to my profile</ButtonLink>}
            />
        )
    } else if (error && error.status !== 401) {
        heroTitle = 'Could not load payment'
        heroSubtitle = error.message
        progress = 0.15
        content = <ErrorBlock title="Could not load this payment" message={error.message} onRetry={retry} />
    } else if (loading || !payment) {
        content = <LoadingBlock label="Loading your payment…" />
    } else {
        const heading = HEADINGS[stage] || HEADINGS.awaiting
        heroTitle = heading.title
        heroSubtitle = heading.text
        progress = STAGE_PROGRESS[stage] ?? 0.35
        content = (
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
        )
    }

    return (
        <>
            <Head>
                <title>Payment | Anwesha</title>
                <meta name="robots" content="noindex" />
            </Head>
            <AuthLayout
                eyebrow="PAYMENT"
                title={heroTitle}
                subtitle={heroSubtitle}
                progress={progress}
                wide
                hideCardHeader
            >
                <div className={editorialStyles.creamScope}>{content}</div>
            </AuthLayout>
        </>
    )
}
