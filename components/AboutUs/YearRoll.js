import { useEffect, useRef, useState } from 'react'
import { prefersStill } from '../Profile/redesign/motion'

/** "Anwesha'27", counting up from the first fest ('10) when it comes on screen. */
export default function YearRoll() {
    const root = useRef(null)
    const [year, setYear] = useState(27)

    useEffect(() => {
        if (prefersStill()) return
        let timer
        const seen = new IntersectionObserver(([{ isIntersecting }]) => {
            if (!isIntersecting) return
            seen.disconnect()
            let now = 10
            setYear(now)
            timer = setInterval(() => {
                now += 1
                setYear(now)
                if (now === 27) clearInterval(timer)
            }, 85)
        })
        seen.observe(root.current)
        return () => {
            seen.disconnect()
            clearInterval(timer)
        }
    }, [])

    return (
        <span ref={root} role="text" aria-label="Anwesha’27">
            Anwesha&rsquo;{year}
        </span>
    )
}
