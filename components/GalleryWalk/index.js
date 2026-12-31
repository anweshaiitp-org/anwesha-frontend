import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import ListView from './ListView'
import PhotoDetail from './PhotoDetail'
import { collections, hasWebGL, photos } from './photo'
import styles from './GalleryWalk.module.css'

const Rotunda = dynamic(() => import('./Rotunda'), { ssr: false })

const VIEW_KEY = 'anwesha-gallery-view'
const VIEWS = [
    { value: 'gallery', label: 'Gallery' },
    { value: 'list', label: 'List' },
]

const readView = () => {
    try {
        return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'gallery'
    } catch {
        return 'gallery'
    }
}

export default function GalleryWalk() {
    // null until mounted: the server can't know the saved view or the browser's WebGL support
    const [view, setView] = useState(null)
    const [canWalk, setCanWalk] = useState(true)
    const [startAt, setStartAt] = useState(null)
    const [detail, setDetail] = useState(null) // { index, rectOf }

    useEffect(() => {
        const webgl = hasWebGL()
        setCanWalk(webgl)
        setView(webgl ? readView() : 'list')
        const root = document.documentElement
        root.classList.add(styles.locked)
        return () => root.classList.remove(styles.locked)
    }, [])

    const pickView = useCallback((next, slug = null) => {
        setStartAt(slug)
        setView(next)
        try {
            localStorage.setItem(VIEW_KEY, next)
        } catch {
            // private mode: the choice just isn't remembered
        }
    }, [])

    const openPhoto = useCallback((id, rectOf) => {
        setDetail({ index: photos.findIndex((p) => p.id === id), rectOf })
    }, [])

    const openCollection = useCallback(
        (slug) => pickView('list', slug),
        [pickView]
    )

    const closeDetail = useCallback(() => setDetail(null), [])

    const walkFailed = useCallback(() => {
        setCanWalk(false)
        setView('list')
    }, [])

    return (
        <div className={styles.root}>
            <h1 className={styles.srOnly}>Glimpse Anwesha&apos;26</h1>

            {canWalk && view && (
                <fieldset className={styles.switch}>
                    <legend className={styles.srOnly}>View</legend>
                    {VIEWS.map(({ value, label }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={view === value}
                            onClick={() => pickView(value)}
                        >
                            {label}
                        </button>
                    ))}
                </fieldset>
            )}

            {view === 'gallery' && (
                <Rotunda
                    paused={detail !== null}
                    onOpenPhoto={openPhoto}
                    onOpenCollection={openCollection}
                    onFail={walkFailed}
                />
            )}
            {view === 'list' && (
                <ListView
                    collections={collections}
                    startAt={startAt}
                    paused={detail !== null}
                    onOpenPhoto={openPhoto}
                />
            )}

            {detail && (
                <PhotoDetail
                    startIndex={detail.index}
                    rectOf={detail.rectOf}
                    onClose={closeDetail}
                />
            )}
        </div>
    )
}
