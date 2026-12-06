import { useContext } from 'react'
import Link from 'next/link'
import styles from '../../styles/homepage.module.css'
import { AuthContext } from '../authContext'
import { eventTitle, useFestCatalog, useSpecialEvents } from '../../lib/useFestCatalog'
import { LiveBadge } from '../Fest/festive'

const cn = (...classes) => classes.filter(Boolean).join(' ')

const EXPLORE = { href: '/events', label: 'Explore Events' }

const primaryCta = (passesLive, loggedIn) => {
    if (passesLive) return { href: '/anweshapass', label: 'Get Passes', live: true }
    if (loggedIn) return EXPLORE
    return { href: '/userRegister', label: 'Register' }
}

const secondaryCta = (featured, primary) => {
    const name = eventTitle(featured)
    if (featured?.id && name) return { href: `/events/${encodeURIComponent(featured.id)}`, label: name }
    return primary.href === EXPLORE.href ? null : EXPLORE
}

function HeroCta({ cta, pending }) {
    return (
        <Link
            href={cta.href}
            className={cn(styles.sexy_button, styles.sexy_button_small, styles.hero_cta)}
            aria-label={cta.live ? `${cta.label}, on sale now` : undefined}
            aria-busy={pending || undefined}
        >
            {cta.live && (
                <span className={styles.hero_cta_ribbon} aria-hidden="true">
                    <LiveBadge />
                </span>
            )}
            <span className={cn(styles.hero_cta_label, 'transition-opacity duration-300', pending && 'opacity-0')} title={cta.label}>
                {cta.label}
            </span>
        </Link>
    )
}

export default function HeroCtas() {
    const auth = useContext(AuthContext)
    const fest = useFestCatalog()
    const special = useSpecialEvents()
    const primary = primaryCta(fest.passesLive, Boolean(auth?.isAuth))
    const secondary = secondaryCta(special.featured, primary)

    return (
        <div className={styles.hero_button}>
            <HeroCta cta={primary} pending={fest.loading} />
            {secondary && <HeroCta cta={secondary} pending={special.loading} />}
        </div>
    )
}
