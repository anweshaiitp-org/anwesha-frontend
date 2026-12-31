export const DEFAULT_TEAM_SHEET_URL =
    'https://script.google.com/macros/s/AKfycbyrrhTMrKwKp9J6zENlX8lDFxIUbcka-n4ki6wbqVephLiJJH3YruBaWncvfUZYD0jHvg/exec'

// In the order they appear on the team page
export const COMMITTEE_DEFINITIONS = [
    {
        key: 'festcoord',
        titleLine1: 'Fest',
        titleLine2: 'Coordinators',
        defaultRole: 'Fest Coordinator',
        matchers: ['fest coordinator', 'fest coordinators'],
    },
    {
        key: 'mpr',
        titleLine1: 'Media &',
        titleLine2: 'Public Relations',
        defaultRole: 'Media & Public Relations',
        matchers: ['media & public relations', 'media and public relations'],
    },
    {
        key: 'rsp',
        titleLine1: 'Registrations,',
        titleLine2: 'Security & Planning',
        defaultRole: 'Registrations, Security & Planning',
        matchers: [
            'registrations, security & planning',
            'registrations, security and planning',
            // how the sheet spells it
            'registrations, planning & security',
            'registrations, planning and security',
        ],
    },
    {
        key: 'events',
        titleLine1: 'Events &',
        titleLine2: 'Planning',
        defaultRole: 'Events & Planning',
        matchers: ['events & planning', 'events and planning'],
    },
    {
        key: 'spons',
        titleLine1: 'Marketing &',
        titleLine2: 'Sponsorship',
        defaultRole: 'Marketing and Sponsorship',
        matchers: ['marketing and sponsorship', 'marketing & sponsorship'],
    },
    {
        key: 'hospi',
        titleLine1: 'Hospitality &',
        titleLine2: 'Logistics',
        defaultRole: 'Hospitality & Logistics',
        matchers: ['hospitality & logistics', 'hospitality and logistics'],
    },
    {
        key: 'web',
        titleLine1: 'Web & App',
        titleLine2: 'Development',
        defaultRole: 'Web & App Development',
        matchers: ['web & app development', 'web and app development'],
    },
    {
        key: 'production',
        titleLine1: 'Production',
        titleLine2: '',
        defaultRole: 'Production',
        matchers: ['production'],
    },
    {
        key: 'design',
        titleLine1: 'Design',
        titleLine2: '',
        defaultRole: 'Design',
        matchers: ['design'],
    },
    {
        key: 'cx',
        titleLine1: 'CX',
        titleLine2: '',
        defaultRole: 'CX',
        matchers: ['cx'],
    },
]

const IGNORED_VALUES = new Set(['', '-', 'na', 'n/a', 'none', 'nil', 'deactivated'])

export function getDriveImageCandidates(rawUrl) {
    if (typeof rawUrl !== 'string') return ['/ourteam/member-placeholder.png']
    const trimmed = rawUrl.trim()
    if (!trimmed) return ['/ourteam/member-placeholder.png']

    if (trimmed.startsWith('/')) return [trimmed, '/ourteam/member-placeholder.png']

    const driveMatch =
        trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
        trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/)

    if (driveMatch && driveMatch[1]) {
        const id = driveMatch[1]
        return [
            `https://lh3.googleusercontent.com/d/${id}=w600`,
            `https://drive.google.com/thumbnail?id=${id}&sz=w600`,
            `https://drive.google.com/uc?export=view&id=${id}`,
            '/ourteam/member-placeholder.png',
        ]
    }

    if (/^https?:\/\//i.test(trimmed)) return [trimmed, '/ourteam/member-placeholder.png']
    return ['/ourteam/member-placeholder.png']
}

export function normalizeDrivePhotoUrl(rawUrl) {
    return getDriveImageCandidates(rawUrl)[0]
}

export function normalizeInstagramUrl(rawValue) {
    if (typeof rawValue !== 'string') return null
    const trimmed = rawValue.trim()
    if (!trimmed || IGNORED_VALUES.has(trimmed.toLowerCase())) return null

    if (/^https?:\/\//i.test(trimmed)) {
        return /instagram\.com|instagr\.am/i.test(trimmed) ? trimmed : null
    }

    if (/^(www\.)?instagram\.com\//i.test(trimmed)) {
        return `https://${trimmed}`
    }

    const handle = trimmed.replace(/^@+/, '')
    if (/^[a-zA-Z0-9._]+$/.test(handle)) {
        return `https://www.instagram.com/${handle}`
    }

    return null
}

export function normalizeLinkedinUrl(rawValue) {
    if (typeof rawValue !== 'string') return null
    const trimmed = rawValue.trim()
    if (!trimmed || IGNORED_VALUES.has(trimmed.toLowerCase())) return null

    if (/^https?:\/\//i.test(trimmed)) {
        return /linkedin\.com/i.test(trimmed) ? trimmed : null
    }

    if (/^(www\.)?linkedin\.com\//i.test(trimmed)) {
        return `https://${trimmed}`
    }

    return null
}

function resolveCommitteeDefinition(rawRole) {
    const cleaned = typeof rawRole === 'string' ? rawRole.trim() : ''
    const lowered = cleaned.toLowerCase()

    const matched = COMMITTEE_DEFINITIONS.find((def) =>
        def.matchers.some((matcher) => matcher === lowered)
    )
    if (matched) return matched

    const fallbackKey =
        lowered.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'team'
    return {
        key: fallbackKey,
        titleLine1: cleaned || 'Core',
        titleLine2: cleaned ? '' : 'Team',
        defaultRole: cleaned || 'Team Member',
    }
}

export function buildTeamSections(rawMembers) {
    if (!Array.isArray(rawMembers) || rawMembers.length === 0) return []

    // Keep latest form submission if a member submitted more than once
    const dedupedByMember = new Map()
    for (const entry of rawMembers) {
        const name = typeof entry?.name === 'string' ? entry.name.trim() : ''
        const role = typeof entry?.role === 'string' ? entry.role.trim() : ''
        if (!name) continue

        const dedupeKey = `${name.toLowerCase()}::${role.toLowerCase()}`
        dedupedByMember.set(dedupeKey, {
            name,
            role,
            image: normalizeDrivePhotoUrl(entry.photo || entry.image),
            instagram: normalizeInstagramUrl(entry.instagram),
            linkedin: normalizeLinkedinUrl(entry.linkedin),
            email: typeof entry.email === 'string' ? entry.email.trim() : null,
        })
    }

    const grouped = new Map()
    for (const member of dedupedByMember.values()) {
        const def = resolveCommitteeDefinition(member.role)
        if (!grouped.has(def.key)) {
            grouped.set(def.key, {
                key: def.key,
                titleLine1: def.titleLine1,
                titleLine2: def.titleLine2,
                defaultRole: def.defaultRole,
                members: [],
            })
        }
        grouped.get(def.key).members.push({
            ...member,
            role: member.role || def.defaultRole,
        })
    }

    const orderedSections = []
    for (const def of COMMITTEE_DEFINITIONS) {
        const section = grouped.get(def.key)
        if (section && section.members.length > 0) {
            orderedSections.push(section)
            grouped.delete(def.key)
        }
    }

    for (const extraSection of grouped.values()) {
        if (extraSection.members.length > 0) {
            orderedSections.push(extraSection)
        }
    }

    return orderedSections
}

async function fetchWithTimeout(url, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer =
        controller && timeoutMs > 0
            ? setTimeout(() => controller.abort(), timeoutMs)
            : null

    try {
        const response = await fetch(url, {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller ? controller.signal : undefined,
        })
        if (!response.ok) {
            throw new Error(`Endpoint returned HTTP ${response.status}`)
        }
        return await response.json()
    } finally {
        if (timer) clearTimeout(timer)
    }
}

const SERVER_CACHE_TTL_MS = 5 * 60 * 1000
const SERVER_CACHE_KEY = '__anweshaTeamCache'
const SERVER_INFLIGHT_KEY = '__anweshaTeamInflight'

function getServerCache() {
    if (typeof window !== 'undefined') return null
    return globalThis[SERVER_CACHE_KEY] || null
}

function setServerCache(sections) {
    if (typeof window !== 'undefined' || !Array.isArray(sections) || sections.length === 0) {
        return
    }
    globalThis[SERVER_CACHE_KEY] = {
        sections,
        updatedAt: Date.now(),
    }
}

export async function fetchTeamSectionsFromSheet({
    timeoutMs = 15000,
    retries = 1,
    allowApiFallback = true,
    forceFresh = false,
} = {}) {
    const serverCache = getServerCache()
    if (!forceFresh && serverCache && Date.now() - serverCache.updatedAt < SERVER_CACHE_TTL_MS) {
        return serverCache.sections
    }

    const endpoint =
        process.env.NEXT_PUBLIC_TEAM_SHEET_URL ||
        process.env.TEAM_SHEET_URL ||
        DEFAULT_TEAM_SHEET_URL

    // In the browser, prefer /api/team first so users benefit from server caching/dedup
    // and avoid Google Apps Script redirect/adblocker issues, with direct sheet fallback.
    if (allowApiFallback && typeof window !== 'undefined') {
        try {
            const apiUrl = forceFresh ? `/api/team?t=${Date.now()}` : '/api/team'
            const apiPayload = await fetchWithTimeout(apiUrl, timeoutMs)
            if (Array.isArray(apiPayload?.sections) && apiPayload.sections.length > 0) {
                return apiPayload.sections
            }
        } catch {
            // Fall through to direct Google Sheet endpoint
        }
    }

    const runFetch = async () => {
        let lastError = null
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                const payload = await fetchWithTimeout(endpoint, timeoutMs)
                const rawMembers = Array.isArray(payload) ? payload : payload?.members
                const sections = buildTeamSections(rawMembers)
                if (sections.length > 0) {
                    setServerCache(sections)
                    return sections
                }
                throw new Error('Sheet returned zero team sections')
            } catch (error) {
                lastError = error
                if (attempt < retries) {
                    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
                }
            }
        }

        if (serverCache?.sections?.length > 0) {
            return serverCache.sections
        }

        throw lastError || new Error('Failed to fetch team sections')
    }

    if (typeof window === 'undefined') {
        if (!globalThis[SERVER_INFLIGHT_KEY]) {
            globalThis[SERVER_INFLIGHT_KEY] = runFetch().finally(() => {
                globalThis[SERVER_INFLIGHT_KEY] = null
            })
        }
        return globalThis[SERVER_INFLIGHT_KEY]
    }

    return runFetch()
}
