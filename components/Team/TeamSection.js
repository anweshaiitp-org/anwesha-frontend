import { useEffect, useRef } from 'react'
import TeamCard from './TeamCard'
import styles from './Team.module.css'

const TONES = ['wine', 'forest', 'navy', 'bronze', 'teal', 'slate']

// The same words in any order count as the same name
const plain = (text) =>
    (
        String(text || '')
            .toLowerCase()
            .match(/[a-z]+/g) || []
    )
        .filter((word) => word !== 'and')
        .map((word) => word.replace(/s$/, ''))
        .sort()
        .join(' ')

/** A committee: its heading, then its people, all in the committee's own colour. */
export default function TeamSection({ section, index }) {
    const ref = useRef(null)
    const { members } = section
    const title = `${section.titleLine1} ${section.titleLine2}`.trim()

    useEffect(() => {
        const cards = [...ref.current.querySelectorAll('[data-card]')]

        // Portraits rise one after another as the row scrolls in.
        const enter = new IntersectionObserver(
            (entries) => {
                entries
                    .filter((e) => e.isIntersecting)
                    .forEach(({ target }, i) => {
                        target.style.setProperty('--delay', `${i * 80}ms`)
                        target.dataset.in = ''
                        enter.unobserve(target)
                    })
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
        )
        cards.forEach((card) => enter.observe(card))

        // No hover on touch screens: whoever is in the middle of the screen gets the colour.
        let centre = null
        if (window.matchMedia('(hover: none)').matches) {
            centre = new IntersectionObserver(
                (entries) =>
                    entries.forEach(({ target, isIntersecting }) =>
                        target.toggleAttribute('data-lit', isIntersecting)
                    ),
                { rootMargin: '-46% 0px -46% 0px' }
            )
            cards.forEach((card) => centre.observe(card))
        }

        return () => {
            enter.disconnect()
            centre?.disconnect()
        }
    }, [members])

    return (
        <section
            ref={ref}
            className={styles.section}
            data-tone={TONES[index % TONES.length]}
            aria-labelledby={`team-${section.key}`}
        >
            <h2 id={`team-${section.key}`} className={styles.heading}>
                {title}
            </h2>
            <ul className={styles.row} data-count={Math.min(members.length, 6)}>
                {members.map((member) => (
                    <TeamCard
                        key={`${member.name}-${member.image}`}
                        member={member}
                        // The heading already says it when the role is just the committee's name
                        role={
                            plain(member.role) === plain(title)
                                ? ''
                                : member.role
                        }
                        eager={index === 0}
                    />
                ))}
            </ul>
        </section>
    )
}
