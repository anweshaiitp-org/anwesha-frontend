// Structured data (schema.org) that lets Google show dates, places and breadcrumbs with a result.
import { OG_IMAGE, SITE_URL, absoluteUrl } from './site'

const CAMPUS = {
    '@type': 'Place',
    name: 'Indian Institute of Technology Patna',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'Bihta',
        addressLocality: 'Patna',
        addressRegion: 'Bihar',
        postalCode: '801106',
        addressCountry: 'IN',
    },
}
const ORGANIZER = { '@type': 'Organization', name: 'Anwesha, IIT Patna', url: SITE_URL }

export const FESTIVAL = {
    '@context': 'https://schema.org',
    '@type': 'Festival',
    '@id': `${SITE_URL}/#festival`,
    name: 'Anwesha 2027',
    description:
        'The annual socio-cultural festival of IIT Patna featuring pronites, celebrity performances, cultural competitions, workshops, and exhibitions.',
    url: SITE_URL,
    image: OG_IMAGE,
    startDate: '2027-02-05',
    endDate: '2027-02-07',
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: CAMPUS,
    organizer: ORGANIZER,
}

const isoOf = (value) => {
    const date = value ? new Date(value) : null
    return date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined
}

const breadcrumbs = (title, path) => ({
    '@type': 'BreadcrumbList',
    itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Events', item: absoluteUrl('/events') },
        { '@type': 'ListItem', position: 3, name: title, item: absoluteUrl(path) },
    ],
})

/** Google accepts an event only with its date, so one without a date gets just its place in the site. */
export const eventStructuredData = ({ event, title, description, path, image }) => {
    const url = absoluteUrl(path)
    const start = isoOf(event.start_time)
    const venue = event.venue || event.Venue
    const online = Boolean(event.is_online)
    const graph = [breadcrumbs(title, path)]
    if (start) {
        graph.push({
            '@type': 'Event',
            name: title,
            description: description || undefined,
            url,
            image: absoluteUrl(image),
            startDate: start,
            endDate: isoOf(event.end_time),
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: `https://schema.org/${online ? 'Online' : 'Offline'}EventAttendanceMode`,
            location: online
                ? { '@type': 'VirtualLocation', url }
                : { ...CAMPUS, name: venue ? `${venue}, IIT Patna` : CAMPUS.name },
            organizer: ORGANIZER,
            superEvent: { '@type': 'Festival', name: FESTIVAL.name, url: SITE_URL, startDate: FESTIVAL.startDate, endDate: FESTIVAL.endDate, location: CAMPUS },
            // The price of a parent event is that of its sub-events
            offers: event.is_parent || event.registration_fee === undefined
                ? undefined
                : { '@type': 'Offer', price: Number(event.registration_fee) || 0, priceCurrency: 'INR', availability: 'https://schema.org/InStock', url },
        })
    }
    return { '@context': 'https://schema.org', '@graph': graph }
}
