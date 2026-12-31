import { LegalPageLayout } from '../components/Legal/LegalPageLayout'
import { PRIVACY_GROUPS, PRIVACY_SECTIONS } from '../components/Legal/privacyContent'
import styles from '../styles/legal-document.module.css'

export default function PrivacyPage() {
    return (
        <LegalPageLayout
            variant="vault"
            metaTitle="Privacy Policy | Anwesha 2027 · IIT Patna"
            description="Privacy Policy for Anwesha 2027, Indian Institute of Technology Patna."
            title={
                <>
                    Privacy <span>Policy</span>
                </>
            }
            lead="Your privacy matters."
            sections={PRIVACY_SECTIONS}
            groups={PRIVACY_GROUPS}
            next={{ href: '/terms', label: 'Terms & Conditions' }}
            art={
                <>
                    <i className={styles.rings} />
                    {/* The blindfolded statue from the festival artwork: nobody peeks */}
                    <img src="/home27/hero/passes-statue.webp" alt="" className={styles.statue} />
                    <svg viewBox="0 0 48 60" className={styles.floatingLock}>
                        <path d="M12 28V18a12 12 0 0 1 24 0v10" />
                        <rect x="3" y="26" width="42" height="32" rx="7" />
                        <path d="M24 38a4 4 0 0 1 2 7.4V50h-4v-4.6A4 4 0 0 1 24 38Z" />
                    </svg>
                </>
            }
        />
    )
}
