import { useEffect, useRef } from 'react'
import Head from 'next/head'
import Seo from '../components/Seo'

// The map is a self-contained document (public/campus-map-embed.html). It is framed so its
// global styles and scripts stay isolated from the rest of the site.
// Keep its name different from this page: on Vercel, public/map.html collides
// with the prerendered /map page and returns 404.
export default function CampusMap() {
    const frame = useRef(null)

    // Zooming on this page only ever zooms the map, never the page around it.
    // Ctrl+0 still works, so a page that is already zoomed can be reset.
    useEffect(() => {
        const map = () => frame.current?.contentWindow?.IITP?.map
        const onWheel = (e) => {
            if (e.ctrlKey || e.metaKey) e.preventDefault()
        }
        const onKey = (e) => {
            if (!(e.ctrlKey || e.metaKey)) return
            if (!['+', '=', '-', '_'].includes(e.key)) return
            e.preventDefault()
            if (e.key === '-' || e.key === '_') map()?.zoomOut()
            else map()?.zoomIn()
        }
        const stop = (e) => e.preventDefault()
        const root = document.documentElement
        const before = root.style.touchAction
        root.style.touchAction = 'pan-x pan-y'
        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('keydown', onKey)
        document.addEventListener('gesturestart', stop, { passive: false })
        return () => {
            root.style.touchAction = before
            window.removeEventListener('wheel', onWheel)
            window.removeEventListener('keydown', onKey)
            document.removeEventListener('gesturestart', stop)
        }
    }, [])

    return (
        <>
            <Seo
                title="IIT Patna Campus Map | Anwesha 2027"
                description="Interactive 2D and 3D map of the IIT Patna campus. Find venues, hostels, food and gates, and get directions during Anwesha 2027."
                path="/map"
            />
            <Head>
                <meta
                    key="viewport"
                    name="viewport"
                    content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
                />
                <link rel="preconnect" href="https://cdn.jsdelivr.net" />
            </Head>
            <iframe
                ref={frame}
                className="map-frame"
                src="/campus-map-embed.html"
                title="IIT Patna campus map"
                allow="geolocation; fullscreen"
            />
            <style jsx>{`
                /* 70px is the height of the fixed navbar */
                .map-frame {
                    position: fixed;
                    top: 70px;
                    left: 0;
                    width: 100%;
                    height: calc(100vh - 70px);
                    height: calc(100dvh - 70px);
                    border: 0;
                }
            `}</style>
        </>
    )
}
