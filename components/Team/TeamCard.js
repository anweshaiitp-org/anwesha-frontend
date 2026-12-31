import { useState } from 'react'
import { Instagram, Linkedin, Mail } from 'lucide-react'
import { getDriveImageCandidates } from '../../lib/teamSheet'
import { cutoutsOf } from './portraits'
import styles from './Team.module.css'

const PLACEHOLDER = '/ourteam/member-placeholder.png'

const isHttpUrl = (url) =>
    typeof url === 'string' && /^https?:\/\//i.test(url.trim())
const isEmail = (email) =>
    typeof email === 'string' &&
    email.includes('@') &&
    email.trim().toLowerCase() !== 'user@example.com'

/**
 * One person: a portrait under an arch, name and links below. Portraits are black and white
 * until the card is hovered, focused, or (on touch) scrolled to the middle of the screen.
 */
export default function TeamCard({ member, role, eager }) {
    const cutouts = cutoutsOf(member)
    // A cut-out portrait if one was prepared for this photo, then the photo itself.
    const sources = [
        ...(cutouts ? [cutouts.full] : []),
        ...getDriveImageCandidates(member.image),
    ]
    const [attempt, setAttempt] = useState(0)
    const src = sources[Math.min(attempt, sources.length - 1)]
    const isCutout = Boolean(cutouts) && attempt === 0
    const name = member.name.trim()

    const links = [
        isEmail(member.email) && {
            href: `mailto:${member.email.trim()}`,
            label: `Email ${name}`,
            Icon: Mail,
        },
        isHttpUrl(member.linkedin) && {
            href: member.linkedin.trim(),
            label: `${name} on LinkedIn`,
            Icon: Linkedin,
        },
        isHttpUrl(member.instagram) && {
            href: member.instagram.trim(),
            label: `${name} on Instagram`,
            Icon: Instagram,
        },
    ].filter(Boolean)

    return (
        <li className={styles.card} data-card="">
            <div className={styles.arch}>
                <img
                    src={src}
                    alt={src === PLACEHOLDER ? '' : `Portrait of ${name}`}
                    className={isCutout ? styles.cutout : styles.photo}
                    loading={eager ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    onError={() =>
                        setAttempt((n) => Math.min(n + 1, sources.length - 1))
                    }
                />
            </div>
            <h3>{name}</h3>
            {role && <p>{role}</p>}
            {links.length > 0 && (
                <div className={styles.links}>
                    {links.map(({ href, label, Icon }) => (
                        <a
                            key={label}
                            href={href}
                            aria-label={label}
                            {...(href.startsWith('http')
                                ? {
                                      target: '_blank',
                                      rel: 'noopener noreferrer',
                                  }
                                : {})}
                        >
                            <Icon
                                size={19}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        </a>
                    ))}
                </div>
            )}
        </li>
    )
}
