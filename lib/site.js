export const SITE_URL = 'https://anwesha.iitp.ac.in'
export const SITE_NAME = 'Anwesha 2027 | IIT Patna'
export const OG_IMAGE = `${SITE_URL}/og-image.jpg`

export const absoluteUrl = (path) =>
    /^https?:\/\//.test(path || '') ? path : `${SITE_URL}${path === '/' ? '' : path || ''}`

/**
 * Pages Google may list, in the order of the sitemap. Event pages are added by pages/sitemap.xml.js.
 * A page that is not here can still be found; to keep one out of Google add it to HIDDEN_PAGES.
 */
export const PUBLIC_PAGES = [
    '/',
    '/events',
    '/anweshapass',
    '/schedule',
    '/workshops',
    '/campusambassador',
    '/social-icon',
    '/gallery',
    '/aboutus',
    '/ourteam',
    '/oursponsors',
    '/map',
    '/contact',
    '/merch',
    '/developers',
    '/terms',
    '/privacy',
]

/** Private, old and test pages (the `pathname` of the Next.js router). They ask Google not to list them. */
export const HIDDEN_PAGES = new Set([
    '/404',
    '/_error',
    '/all-multicity',
    '/all-multicity-mobile',
    '/alumni-outreach',
    '/ca-login',
    '/ca-register',
    '/campusambassador24',
    '/change-password',
    '/coming-soon',
    '/complete-profile',
    '/event-registration/[slug]',
    '/forgot-password',
    '/forms/[formId]',
    '/index_beta',
    '/index_current',
    '/index_old',
    '/jumscare',
    '/jumscare_sound',
    '/jumscaretimeout',
    '/leaderboard',
    '/merchandise',
    '/metaverse',
    '/newRegistrationPageRoute',
    '/newsletter',
    '/password-reset',
    '/pay/[paymentId]',
    '/payment-status',
    '/portal/[formId]',
    '/profile',
    '/pronite',
    '/reset-password/[token]',
    '/send-verification',
    '/set-password',
    '/social-icon/dashboard',
    '/social-icon/leaderboard',
    '/social-icon/register',
    '/socialicon24',
    '/submit-id',
    '/test-payment',
    '/ticket',
    '/ticket-preview',
    '/user/reset_password/[slug]',
    '/verify-email',
    '/verify-email/[token]',
])

export const isHiddenPage = (pathname) => HIDDEN_PAGES.has(pathname) || pathname.startsWith('/multicity/')
