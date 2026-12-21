// Remembers a Campus Ambassador referral code from a share link (?ref=CODE) for the rest of the
// browser session, so it survives the Google sign-up detour through /complete-profile.
const KEY = 'anwesha_ca_ref'
const CODE_RE = /^[A-Za-z0-9]{4,16}$/

export const captureReferral = (query) => {
    const raw = Array.isArray(query?.ref) ? query.ref[0] : query?.ref
    if (typeof raw === 'string' && CODE_RE.test(raw.trim())) {
        const code = raw.trim().toUpperCase()
        try {
            window.sessionStorage.setItem(KEY, code)
        } catch {
            // storage unavailable; the code is still returned for this page
        }
        return code
    }
    try {
        return window.sessionStorage.getItem(KEY) || ''
    } catch {
        return ''
    }
}

export const referralShareUrl = (code) =>
    typeof window === 'undefined' ? '' : `${window.location.origin}/userRegister?ref=${encodeURIComponent(code)}`
