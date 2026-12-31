import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import styles from '../../styles/legal-document.module.css'

function Entries({ sections, groups, activeId, onPick }) {
    const listRef = useRef(null)
    const markerRef = useRef(null)

    // Slide the marker to the active link, and keep that link in view when the list itself scrolls.
    useEffect(() => {
        const list = listRef.current
        const place = () => {
            const link = list.querySelector('[aria-current]')
            if (!link || !link.offsetHeight) return
            markerRef.current.style.transform = `translateY(${link.offsetTop}px)`
            markerRef.current.style.height = `${link.offsetHeight}px`
            const top = link.offsetTop - list.clientHeight / 2 + link.offsetHeight / 2
            if (list.scrollHeight > list.clientHeight) list.scrollTo({ top, behavior: 'smooth' })
        }
        place()
        const sizes = new ResizeObserver(place)
        sizes.observe(list)
        return () => sizes.disconnect()
    }, [activeId])

    return (
        <div ref={listRef} className={styles.tocList}>
            <i ref={markerRef} className={styles.tocMarker} aria-hidden="true" />
            {groups.map((group) => (
                <div key={group.id}>
                    <p className={styles.tocGroup}>{group.label}</p>
                    <ol>
                        {sections
                            .filter((section) => section.group === group.id)
                            .map((section) => (
                                <li key={section.id}>
                                    <a
                                        href={`#${section.id}`}
                                        aria-current={activeId === section.id ? 'location' : undefined}
                                        onClick={(event) => {
                                            event.preventDefault()
                                            onPick(section.id)
                                        }}
                                    >
                                        <span>{section.num}</span>
                                        {section.title}
                                    </a>
                                </li>
                            ))}
                    </ol>
                </div>
            ))}
        </div>
    )
}

/** Built from the same section list that renders the page. A sidebar on wide screens, a drop-down bar on small ones. */
export function TableOfContents({ sections, groups, activeId, onPick }) {
    const [open, setOpen] = useState(false)
    const barRef = useRef(null)
    const active = sections.find((section) => section.id === activeId) || sections[0]

    useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => {
            if (event.key !== 'Escape') return
            setOpen(false)
            barRef.current?.querySelector('button')?.focus()
        }
        const onDown = (event) => {
            if (!barRef.current?.contains(event.target)) setOpen(false)
        }
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onDown)
        return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onDown)
        }
    }, [open])

    return (
        <>
            <nav className={styles.toc} aria-label="Contents">
                <h2>Contents</h2>
                <Entries sections={sections} groups={groups} activeId={activeId} onPick={onPick} />
            </nav>

            <nav ref={barRef} className={styles.tocBar} aria-label="Contents">
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls="contents-panel"
                    onClick={() => setOpen((value) => !value)}
                >
                    <b>{active.num}</b>
                    <span key={active.id}>{active.title}</span>
                    <small>Contents</small>
                    <ChevronDown size={20} aria-hidden="true" />
                </button>
                <div id="contents-panel" className={styles.tocPanel} data-open={open || undefined}>
                    <Entries
                        sections={sections}
                        groups={groups}
                        activeId={activeId}
                        onPick={(id) => {
                            setOpen(false)
                            onPick(id)
                        }}
                    />
                </div>
            </nav>
        </>
    )
}
