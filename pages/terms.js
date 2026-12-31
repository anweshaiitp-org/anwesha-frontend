import { LegalPageLayout } from '../components/Legal/LegalPageLayout'
import { TERMS_CLAUSES, TERMS_GROUPS } from '../components/Legal/termsContent'
import styles from '../styles/legal-document.module.css'

export default function TermsPage() {
    return (
        <LegalPageLayout
            variant="rulebook"
            metaTitle="Terms & Conditions | Anwesha 2027 · IIT Patna"
            description="Official Terms and Conditions for Anwesha 2027 organised by the Indian Institute of Technology Patna."
            title={
                <>
                    Terms <span>&amp; Conditions</span>
                </>
            }
            lead="By registering for Anwesha 2027, organised by the Indian Institute of Technology Patna, all participants agree to abide by the following Terms & Conditions. These provisions are intended to ensure a safe, organised and enjoyable festival experience for everyone."
            sections={TERMS_CLAUSES}
            groups={TERMS_GROUPS}
            next={{ href: '/privacy', label: 'Privacy Policy' }}
            art={
                <>
                    <i className={styles.sun} />
                    <div className={styles.rulebookCover}>
                        <i />
                        <b>Festival Rulebook</b>
                    </div>
                    <img src="/home27/hero/layer-bird.webp" alt="" className={styles.bird} />
                </>
            }
        />
    )
}
