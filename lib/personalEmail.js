/** New accounts need a personal Gmail address. Existing accounts can still sign in with any email. */
export const isGmail = (email) => /^[a-z0-9](\.?[a-z0-9])*(\+[a-z0-9._-]*)?@gmail\.com$/i.test(String(email || '').trim())

export const PERSONAL_EMAIL_MESSAGE =
    'Please use your personal email ending in @gmail.com. College and other emails are not accepted.'
