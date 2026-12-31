import { useEffect, useState } from 'react'
import { timeLeft } from '../../lib/fest'
import useNow from './useNow'

const MAX_TIMER_MS = 2 ** 31 - 1

/** Whether a deadline is still ahead. Draws again once, when it passes, instead of every second. */
export function useStillAhead(deadline) {
    const at = Date.parse(deadline || '')
    const [, setChecked] = useState(0)

    useEffect(() => {
        let timer
        const wait = () => {
            const left = at - Date.now()
            if (!(left > 0)) return
            // A little late, because a browser may fire a timer a moment early
            timer = setTimeout(() => {
                setChecked(Date.now())
                wait()
            }, Math.min(left + 50, MAX_TIMER_MS))
        }
        wait()
        // Timers sleep with the computer
        const check = () => {
            if (document.visibilityState === 'visible') setChecked(at > Date.now() ? 0 : at)
        }
        document.addEventListener('visibilitychange', check)
        return () => {
            clearTimeout(timer)
            document.removeEventListener('visibilitychange', check)
        }
    }, [at])

    return at > Date.now()
}

/** The ticking " for 9:41 more" of a held booking. Only this text is drawn again every second. */
export default function HoldTime({ until }) {
    const left = timeLeft(until, useNow(1000))
    return left ? ` for ${left} more` : null
}
