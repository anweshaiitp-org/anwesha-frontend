export const DEFAULT_POSTER = '/events/poster.png'

const IST = { timeZone: 'Asia/Kolkata' }

export function normalizeKey(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[\s_-]+/g, '')
}

export function slugifyEventName(value) {
    return String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

export function isAbsolutePosterUrl(url) {
    return Boolean(url && (url.startsWith('http://') || url.startsWith('https://')))
}

export function isLocalAssetPath(url) {
    if (!url) return false
    return (
        url === '/events/poster.png' ||
        url === '/events/poster1.png' ||
        url === 'events/poster.png' ||
        url === 'events/poster1.png' ||
        url.startsWith('/images/') ||
        url.startsWith('/pics/') ||
        url.startsWith('/home/') ||
        url.startsWith('/assets/') ||
        url.startsWith('/multicity/')
    )
}

export function isS3PosterKey(url) {
    if (!url) return false
    return !isAbsolutePosterUrl(url) && !isLocalAssetPath(url)
}

export function makePosterUrl(url, mediaBase) {
    if (!url) return DEFAULT_POSTER
    if (isAbsolutePosterUrl(url)) return url
    if (isLocalAssetPath(url)) {
        return url.startsWith('/') ? url : `/${url}`
    }
    if (!mediaBase) return ''
    const base = String(mediaBase).replace(/\/$/, '')
    const path = url.startsWith('/') ? url : `/${url}`
    return `${base}${path}`
}

export function inferCategoryFromEvent(ev) {
    const tags = Array.isArray(ev.tags)
        ? ev.tags.map((t) => String(t).replace(/_/g, ' ').trim()).filter(Boolean)
        : []
    if (tags.length > 0) return tags

    const text = `${ev.Event || ''} ${ev.club || ''} ${ev.name || ''}`.toLowerCase()
    const inferred = []
    if (/dance|heelturn|step up/.test(text)) inferred.push('Dance')
    if (/sing|music|band|syngphony|satanz/.test(text)) inferred.push('Music')
    if (/art|paint|mural|darpan|arteest|incorporart|moodboard|vincestroke|rangmerch/.test(text))
        inferred.push('Fine Arts')
    if (/drama|act|play|mime|ekal|maidan|silent expo|yavanika/.test(text)) inferred.push('Theatre')
    if (/poem|poetry|speaking|quiz|bespoke|parakh|imagination|syahi|hoot|\bqc\b/.test(text))
        inferred.push('Literary & Quiz')
    if (/fashion|verve|mr-ms|mr\. & ms|mrms/.test(text)) inferred.push('Fashion')
    if (/film|reel|photo|pixel|anime/.test(text)) inferred.push('Film & Media')
    if (/cook|mixology|epicurean/.test(text)) inferred.push('Culinary')
    if (/escape|puzzle|hexachrome|chronoshift|protoui|e-cell|ui ux/.test(text))
        inferred.push('Strategy & Design')
    if (/comedy|standup/.test(text)) inferred.push('Comedy')
    if (inferred.length === 0) inferred.push('Cultural')
    return inferred
}

export function formatEventTitle(rawName) {
    const parts = String(rawName || '').split('#')
    return {
        title: (parts[0] || '').trim(),
        subtitle: (parts[1] || '').trim(),
    }
}

export function formatShortDate(startTime, rawDate) {
    if (startTime) {
        const d = new Date(startTime)
        if (!Number.isNaN(d.getTime())) {
            return d.toLocaleDateString('en-IN', {
                ...IST,
                day: 'numeric',
                month: 'short',
            })
        }
    }
    const clean = String(rawDate || '').trim()
    if (!clean || /^\d{1,2}$/.test(clean)) return ''
    return clean
}

export function formatFee(fee) {
    const raw = String(fee ?? '').trim()
    if (!raw) return ''
    const num = Number(raw)
    if (Number.isNaN(num)) return raw
    if (num <= 0) return 'Free'
    return `₹${num.toLocaleString('en-IN')}`
}

export function formatTeamLabel(ev) {
    if (ev.max_team_size) {
        if (ev.max_team_size === 1) return 'Solo'
        if (ev.min_team_size === ev.max_team_size) return `${ev.max_team_size} members`
        return `${ev.min_team_size || 1}–${ev.max_team_size} members`
    }
    return ''
}

export function getMode(ev) {
    if (typeof ev.is_online === 'boolean') return ev.is_online ? 'Online' : 'On campus'
    const modeRaw = String(ev.Mode || ev.mode || '').trim().toLowerCase()
    if (modeRaw === 'online') return 'Online'
    if (modeRaw === 'offline' || modeRaw === 'on campus') return 'On campus'
    return ''
}

export function normalizeEvent(ev, mediaBase) {
    const rawName = ev.name || ev.title || ev['Event Name'] || ev.Event || ''
    const { title, subtitle } = formatEventTitle(rawName)
    const id = ev.id || ev._id || slugifyEventName(title || rawName)
    const posterCandidate = ev.poster_url || ev.poster || ev.poster_file || ev.image
    const poster = makePosterUrl(posterCandidate, mediaBase)
    const categories = inferCategoryFromEvent({ ...ev, name: rawName })
    const rawDescription = String(ev.description || ev.Description || '')
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/\\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

    return {
        ...ev,
        id,
        rawName,
        title: title || 'Untitled Event',
        subtitle: subtitle || (ev.Event ? String(ev.Event).trim() : ''),
        club: String(ev.club || ev[' Club'] || '').trim(),
        poster,
        rawPosterKey: posterCandidate || '',
        categories,
        primaryCategory: categories[0] || 'Cultural',
        mode: getMode(ev),
        dateLabel: formatShortDate(ev.start_time, ev.Date),
        venue: String(ev.venue || ev.Venue || '').trim(),
        feeLabel: formatFee(ev.registration_fee),
        teamLabel: formatTeamLabel(ev),
        shortDescription: rawDescription,
        href: `/events/${encodeURIComponent(id)}`,
        rulebookUrl:
            ev.video && !/youtu/i.test(ev.video)
                ? ev.video
                : ev.Rulebook && /^https?:\/\//i.test(ev.Rulebook)
                  ? ev.Rulebook
                  : '',
    }
}

export function getSpotlightEvents(events, specialEvents) {
    if (Array.isArray(specialEvents) && specialEvents.length > 0) {
        return specialEvents.slice(0, 3)
    }
    if (!Array.isArray(events) || events.length === 0) return []
    const specials = events.filter((ev) => ev.is_special)
    if (specials.length > 0) {
        const picked = [...specials.slice(0, 3)]
        const usedIds = new Set(picked.map((ev) => ev.id))
        for (const ev of events) {
            if (picked.length >= 3) break
            if (!usedIds.has(ev.id)) {
                picked.push(ev)
                usedIds.add(ev.id)
            }
        }
        return picked
    }
    return events.slice(0, 3)
}

export function sortEventsForGrid(events) {
    if (!Array.isArray(events) || events.length === 0) return []
    return [...events].sort((a, b) => {
        const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : Number.MAX_SAFE_INTEGER
        const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : Number.MAX_SAFE_INTEGER
        if (orderA !== orderB) return orderA - orderB
        if (a.is_special !== b.is_special) return a.is_special ? -1 : 1
        return 0
    })
}
