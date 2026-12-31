import { memo, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import styles from '../../../styles/profile-redesign.module.css'

const SECTIONS = [
    { id: 'passes', label: 'Pass' },
    { id: 'events', label: 'My events' },
    // { id: 'accommodation', label: 'Stay' }, // The stay section is commented out in pages/profile.js
    { id: 'explore', label: 'What’s next' },
]

export const SectionNav = memo(function SectionNav({ onNavigate }) {
    const [activeId, setActiveId] = useState(SECTIONS[0].id)

    useEffect(() => {
        const update = () => {
            const reached = SECTIONS.filter(({ id }) => {
                const element = document.getElementById(id)
                return element && element.getBoundingClientRect().top <= 170
            })
            const last = document.getElementById('explore')
            const atEnd = last && last.getBoundingClientRect().bottom <= window.innerHeight
            setActiveId(atEnd && window.scrollY > 0 ? 'explore' : (reached[reached.length - 1] || SECTIONS[0]).id)
        }
        update()
        window.addEventListener('scroll', update, { passive: true })
        return () => window.removeEventListener('scroll', update)
    }, [])

    return (
        <nav className={styles.sectionNav} aria-label="Profile sections">
            <ul className={styles.container}>
                {SECTIONS.map(({ id, label }) => {
                    const isActive = activeId === id
                    return (
                        <li key={id} className={styles.sectionNavItem}>
                            <a
                                href={`#${id}`}
                                aria-current={isActive ? 'true' : undefined}
                                onClick={(event) => {
                                    event.preventDefault()
                                    onNavigate(id)
                                }}
                            >
                                {label}
                            </a>
                            {isActive && (
                                <motion.span
                                    layoutId="profileSectionIndicator"
                                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                                    className={styles.sectionNavIndicator}
                                    aria-hidden="true"
                                />
                            )}
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
})
