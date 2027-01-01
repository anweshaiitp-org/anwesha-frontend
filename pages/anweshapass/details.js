import { useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ArrowLeft } from 'lucide-react'
import { Alert, LoadingBlock } from '../../components/Fest/ui'
import GuestForm from '../../components/Passes/GuestForm'
import usePassCheckout from '../../components/Passes/usePassCheckout'
import styles from '../../components/Passes/Passes.module.css'
import { useFestCatalog } from '../../lib/useFestCatalog'

const PASSES_PATH = '/anweshapass'

/** Buying the pass without logging in. Someone who is logged in buys it on the passes page. */
export default function GuestDetailsPage() {
    const { replace } = useRouter()
    const fest = useFestCatalog()
    const checkout = usePassCheckout({ fest, me: null, meLoading: false, reloadMe: () => {}, basePath: PASSES_PATH })
    const { isAuth, packageOpen, variant, tier, packagePrice, loginHref } = checkout

    useEffect(() => {
        if (isAuth) replace(`${PASSES_PATH}#passes`)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the router changes on every render
    }, [isAuth])

    let content
    if (fest.loading || isAuth) content = <LoadingBlock label="Loading…" />
    else if (!packageOpen) content = <Alert tone="warning">{fest.error || 'Passes are not on sale right now. Please check back soon.'}</Alert>
    else {
        content = <GuestForm loginHref={loginHref} passTier={tier} withStay={Boolean(variant)} price={packagePrice} onCatalogChange={fest.refresh} />
    }

    return (
        <>
            <Head>
                <title>Your details | Anwesha 2027 Fest Pass</title>
            </Head>
            <div className={styles.page}>
                <div className={`${styles.guest} ${styles.guestPage}`}>
                    <Link href={`${PASSES_PATH}#passes`} className={styles.back}>
                        <ArrowLeft size={18} aria-hidden="true" />
                        Back to passes
                    </Link>
                    <h1>Your details</h1>
                    <p>
                        3-day pass{variant ? ' with stay and food' : ''} for one person. Have an account?{' '}
                        <Link href={loginHref} className={styles.textLink}>
                            Log in
                        </Link>
                    </p>
                    <div className={styles.guestCard}>{content}</div>
                </div>
            </div>
        </>
    )
}
