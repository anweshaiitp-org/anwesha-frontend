import Seo from '../components/Seo'
import GalleryWalk from '../components/GalleryWalk'

export default function GalleryPage() {
    return (
        <>
            <Seo
                title="Photo Gallery of Anwesha'26 | IIT Patna"
                description="Walk through Anwesha'26, the annual cultural festival of IIT Patna: pronites, comedy, culture and campus thrills in photos."
                path="/gallery"
            />
            <GalleryWalk />
        </>
    )
}
