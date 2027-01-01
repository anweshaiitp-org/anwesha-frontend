/** Dates as people write them here, 12 / 04 / 2005, and as the server wants them, 2005-04-12. */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/
const two = (value) => String(value).padStart(2, '0')

export const isoOf = (date) =>
    `${String(date.getFullYear()).padStart(4, '0')}-${two(
        date.getMonth() + 1
    )}-${two(date.getDate())}`

export const dateOf = (iso) => {
    const match = ISO.exec(iso || '')
    if (!match) return undefined
    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    )
    return isoOf(date) === iso ? date : undefined
}

const spaced = (digits) =>
    [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
        .filter(Boolean)
        .join(' / ')

export const textOfIso = (iso) => {
    const match = ISO.exec(iso || '')
    return match ? spaced(match[3] + match[2] + match[1]) : ''
}

/** Keeps the date readable while someone types. Browsers fill in a saved birthday as 2005-04-12. */
export const tidyDate = (text) =>
    textOfIso(text.trim()) || spaced(text.replace(/\D/g, ''))

/** Empty until the text is a real date. */
export const isoOfText = (text) => {
    const digits = text.replace(/\D/g, '')
    if (digits.length !== 8) return ''
    const iso = `${digits.slice(4)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`
    return digits.slice(4) >= '1900' && dateOf(iso) ? iso : ''
}
