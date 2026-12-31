import { memo } from 'react'
import { BadgeCheck, Clock, Contact, FileWarning } from 'lucide-react'
import { ButtonLoader } from '../Loader'
import useIdSubmission from './useIdSubmission'
import styles from './IdSubmissionCard.module.css'

const CONTENT = {
    REQUESTED: {
        Icon: Contact,
        tone: 'action',
        title: 'Upload your documents',
        message: 'Your registration is confirmed. Upload your Aadhaar card (PDF without a password) and college ID (PNG, JPG or JPEG) to complete verification and get entry at the fest.',
        button: 'Upload documents',
    },
    REJECTED: {
        Icon: FileWarning,
        tone: 'warning',
        title: 'Documents not accepted',
        message: 'We could not verify the documents you uploaded. The reason is in the email we sent you. Please upload your Aadhaar card (PDF without a password) and college ID (PNG, JPG or JPEG) again.',
        button: 'Re-upload documents',
    },
    UPLOADED: {
        Icon: Clock,
        tone: 'info',
        title: 'Documents under verification',
        message: 'Thanks! We have received your documents. We will email you once they are verified.',
    },
    VERIFIED: {
        Icon: BadgeCheck,
        tone: 'success',
        title: 'ID verified',
        message: 'Your identity documents have been verified.',
    },
}

function IdSubmissionCard({ status, getAuthHeaders, onOpen, opening: externalOpening, onStatusSync }) {
    const { opening: internalOpening, openSubmission } = useIdSubmission(getAuthHeaders, onStatusSync)
    const opening = typeof externalOpening === 'boolean' ? externalOpening : internalOpening
    const handleOpen = onOpen || openSubmission
    const content = CONTENT[status]

    if (!content) return null

    const { Icon } = content

    return (
        <section className={`${styles.card} ${styles[content.tone]}`} aria-live="polite">
            <span className={styles.icon} aria-hidden="true">
                <Icon size={24} />
            </span>
            <div className={styles.body}>
                <h3 className={styles.title}>{content.title}</h3>
                <p className={styles.message}>{content.message}</p>
            </div>
            {content.button && (
                <button
                    type="button"
                    className={styles.button}
                    onClick={handleOpen}
                    disabled={opening}
                >
                    <ButtonLoader loading={opening} label="Opening">
                        {content.button}
                    </ButtonLoader>
                </button>
            )}
        </section>
    )
}

export default memo(IdSubmissionCard)
