import { fetchTeamSectionsFromSheet } from '../../lib/teamSheet'

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', ['GET'])
        return res.status(405).json({ error: 'Method Not Allowed' })
    }

    try {
        const sections = await fetchTeamSectionsFromSheet({
            timeoutMs: 14000,
            retries: 2,
            allowApiFallback: false,
            forceFresh: true,
        })
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        return res.status(200).json({ sections })
    } catch (error) {
        console.warn('API /api/team fetch failed:', error?.message || error)
        return res.status(502).json({ error: 'Unable to fetch team data' })
    }
}
