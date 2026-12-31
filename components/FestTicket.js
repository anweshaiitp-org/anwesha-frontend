import React, { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { PASS_HEIGHT, PASS_WIDTH, drawPass } from '../lib/anweshaPass'

const TEAM_TYPES = { GROUP: 'Group', CONTINGENT: 'Contingent' }

// Only the light design is used. The dark one still works: change this to 'night'.
const LOOK = 'light'

const dayDate = (iso) => {
    const date = new Date(iso || '')
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })
}

/** The one Anwesha ticket for everyone. The days it is valid on always come from the server. The ref gives the canvas, for downloads. */
const FestTicket = React.forwardRef(function FestTicket(
    { name, anweshaId, college, qrToken, validDays, accommodation = false, team, festDays = [], onReady },
    ref
) {
    const canvasRef = useRef(null)
    const [failed, setFailed] = useState(false)
    useImperativeHandle(ref, () => canvasRef.current)

    const days = validDays || []
    const pass = JSON.stringify({
        name: name || 'Ticket holder',
        id: anweshaId || '',
        qr: qrToken || '',
        type: TEAM_TYPES[team?.kind] || 'Individual',
        leader: Boolean(team?.leader),
        team: team?.label || '',
        college: college?.trim() || '',
        days,
        dates: Object.fromEntries(festDays.map((entry) => [entry.day, dayDate(entry.opens_at)])),
        accommodation,
        look: LOOK,
    })

    useEffect(() => {
        let current = true
        setFailed(false)
        drawPass(canvasRef.current, JSON.parse(pass), { scale: 3, current: () => current })
            .then(() => current && onReady?.())
            .catch((error) => {
                console.error('[Ticket] Could not draw the ticket:', error)
                if (current) setFailed(true)
            })
        return () => {
            current = false
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pass])

    const label = `Anwesha 2027 ticket for ${name || 'ticket holder'}, ${days.length ? `day ${days.join(', ')}` : 'no days'}`
    return (
        <>
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={label}
                width={PASS_WIDTH}
                height={PASS_HEIGHT}
                style={{ display: failed ? 'none' : 'block', width: '100%', height: 'auto' }}
            />
            {failed && <p role="alert">The ticket picture could not load. The QR code below still works at the gate.</p>}
        </>
    )
})

export default FestTicket
