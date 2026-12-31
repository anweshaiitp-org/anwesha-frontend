import { eventPath } from '../lib/eventAddress'
import { cacheFor, getPublishedEvents } from '../lib/serverEvents'
import { PUBLIC_PAGES, absoluteUrl } from '../lib/site'

const escapeXml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

const dayOf = (value) => {
    const date = value ? new Date(value) : null
    return date && date.getFullYear() > 2000 ? date.toISOString().slice(0, 10) : ''
}

export async function getServerSideProps({ res }) {
    let events = []
    let seconds = 600
    try {
        events = await getPublishedEvents()
    } catch (error) {
        // The other pages of the site are still worth listing
        console.error('Sitemap without published events:', error.message)
        seconds = 30
    }

    const pages = [
        ...PUBLIC_PAGES.map((path) => ({ path })),
        ...events.map((event) => ({ path: eventPath(event, events), changed: dayOf(event.updated_at) })),
    ]
    const urls = [...new Map(pages.map((page) => [page.path, page])).values()].map(
        ({ path, changed }) =>
            `  <url><loc>${escapeXml(absoluteUrl(path))}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`
    )

    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    cacheFor(res, seconds)
    res.write(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
    )
    res.end()
    return { props: {} }
}

export default function Sitemap() {
    return null
}
