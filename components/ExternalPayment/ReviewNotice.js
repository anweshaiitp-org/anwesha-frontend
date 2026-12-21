import { Hourglass } from 'lucide-react'
import { externalPaymentPath } from '../../lib/externalPayment'
import { Alert, ButtonLink } from '../Fest/ui'

export function ReviewLink({ paymentId, label = 'View payment', variant = 'secondary', size = 'sm', className }) {
    return (
        <ButtonLink href={externalPaymentPath(paymentId)} variant={variant} size={size} className={className}>
            <Hourglass size={14} aria-hidden="true" />
            {label}
        </ButtonLink>
    )
}

export default function ReviewNotice({ paymentId, title = 'Payment under verification', children, className }) {
    return (
        <Alert tone="info" title={title} className={className} action={<ReviewLink paymentId={paymentId} />}>
            {children || 'We received your payment details and the Anwesha team is verifying them with Razorpay. Nothing else is needed from you for now.'}
        </Alert>
    )
}
