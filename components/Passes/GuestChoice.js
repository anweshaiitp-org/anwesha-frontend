import { LogIn, PencilLine } from 'lucide-react'
import Modal from '../Fest/Modal'
import { ButtonLink } from '../Fest/ui'
import styles from './Passes.module.css'

export const GUEST_FORM_PATH = '/anweshapass/details'

function Choice({ icon: Icon, title, text, children }) {
    return (
        <div className={styles.choice}>
            <Icon size={28} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{text}</p>
            {children}
        </div>
    )
}

/** Visitors who are not logged in choose: the login page, or the page where they fill in their details. */
export default function GuestChoice({ open, onClose, loginHref, hasGroups }) {
    return (
        <div className={styles.guest}>
            <Modal open={open} onClose={onClose} title="How do you want to continue?" description="You are not logged in.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Choice icon={LogIn} title="Log in" text={`Use your Anwesha account.${hasGroups ? ' You can also book for a group this way.' : ''}`}>
                        <ButtonLink href={loginHref} data-autofocus>
                            Log in to continue
                        </ButtonLink>
                    </Choice>
                    <Choice icon={PencilLine} title="Fill details manually" text="Book for one person without logging in. Keep your Aadhaar card (PDF) and a photo of your college ID ready.">
                        <ButtonLink href={GUEST_FORM_PATH} variant="secondary">
                            Fill details manually
                        </ButtonLink>
                    </Choice>
                </div>
            </Modal>
        </div>
    )
}
