import { slugifyEventName } from '../components/Events/eventsData'

const titleOf = (event) => String(event?.name || event?.title || '').split('#')[0].trim()

/** "AnimeCon 2027", "anime-con" and "Animecon" are the same address. */
export const eventKey = (value) => {
    const key = String(value || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
    return key.replace(/20\d\d$/, '') || key
}

export const matchesEventAddress = (event, address) => {
    if (!event || !address) return false
    if (event.id === address || event._id === address) return true
    const key = eventKey(address)
    return Boolean(key) && [event.name || event.title, titleOf(event)].some((name) => eventKey(name) === key)
}

/** The one address of an event for Google: its name, or its id where the name is not usable or not unique. */
export const eventPath = (event, all = []) => {
    const title = titleOf(event)
    const slug = slugifyEventName(title.replace(/\s*20\d\d$/, ''))
    const id = event.id || event._id
    const key = eventKey(title)
    const shared = all.filter((other) => eventKey(titleOf(other)) === key).length > 1
    const usable = slug && eventKey(slug) === key && !shared
    return `/events/${usable || !id ? slug : encodeURIComponent(id)}`
}
