const LIMITS = { name: 100, email: 254, phone: 30, message: 5000 }
const NEEDED = ['name', 'email', 'message']

/** Adds a message of the contact page to the spreadsheet that the team works from, through the script inside it. */
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST'])
        return res.status(405).json({ success: false, message: 'Method Not Allowed' })
    }

    const values = {}
    for (const key of Object.keys(LIMITS)) {
        const value = req.body?.[key]
        values[key] = typeof value === 'string' ? value.trim() : ''
        const missing = NEEDED.includes(key) && !values[key]
        if (missing || values[key].length > LIMITS[key]) return res.status(400).json({ success: false, message: `Please check the ${key}.` })
    }

    const url = (process.env.CONTACT_SHEET_SCRIPT_URL || '').trim()
    const key = (process.env.CONTACT_SHEET_KEY || '').trim()
    if (!url || !key) {
        console.error('CONTACT_SHEET_SCRIPT_URL or CONTACT_SHEET_KEY is not set')
        return res.status(503).json({ success: false, message: 'The message could not be saved.' })
    }

    try {
        const response = await fetch(url, { method: 'POST', body: JSON.stringify({ ...values, action: 'add', key }), signal: AbortSignal.timeout(9000) })
        if (!response.ok) throw new Error(`The script answered ${response.status}`)
        const data = await response.json()
        if (!data.ok) throw new Error(`The script refused the message: ${data.code}`)
        return res.status(200).json({ success: true })
    } catch (error) {
        console.error('Contact message could not be saved:', error?.message || error)
        return res.status(502).json({ success: false, message: 'The message could not be saved.' })
    }
}
