import { useEffect, useState } from 'react'
import useNow from './useNow'
import { cx } from './ui'

const DAY = 86400000
const HOUR = 3600000
const MINUTE = 60000

const splitDuration = (ms) => ({
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / HOUR),
    minutes: Math.floor((ms % HOUR) / MINUTE),
    seconds: Math.floor((ms % MINUTE) / 1000),
})

const pad = (value) => String(value).padStart(2, '0')

export default function Countdown({ target, label = 'Anwesha begins in', className, tone = 'dark' }) {
    const targetMs = Date.parse(target || '')
    const valid = Number.isFinite(targetMs)
    const [mounted, setMounted] = useState(false)
    const now = useNow(1000, valid && mounted)

    useEffect(() => {
        setMounted(true)
    }, [])

    if (!valid || !mounted || targetMs - now <= 0) return null

    const parts = splitDuration(targetMs - now)
    const units = [
        { key: 'days', value: String(parts.days), unit: parts.days === 1 ? 'day' : 'days' },
        { key: 'hours', value: pad(parts.hours), unit: 'hrs' },
        { key: 'minutes', value: pad(parts.minutes), unit: 'min' },
        { key: 'seconds', value: pad(parts.seconds), unit: 'sec' },
    ]

    return (
        <div className={cx('flex flex-col items-center gap-2', className)}>
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.25em] text-[#e9ddf0]">{label}</p>
            <div
                role="timer"
                aria-label={`${label} ${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes`}
                className="flex items-stretch gap-1.5 sm:gap-2"
            >
                {units.map((entry) => (
                    <span
                        key={entry.key}
                        aria-hidden="true"
                        className={cx(
                            'flex min-w-[3.4rem] flex-col items-center rounded-xl border px-2 py-1.5 sm:min-w-[4rem]',
                            tone === 'dark' ? 'border-[rgba(242,226,121,0.35)] bg-black/50 backdrop-blur-sm' : 'border-[rgba(231,193,101,0.25)] bg-[#241530]'
                        )}
                    >
                        <span className="font-display text-xl tabular-nums leading-none text-[#F2E279] sm:text-2xl">{entry.value}</span>
                        <span className="mt-1 font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-[#d8cbe2]">{entry.unit}</span>
                    </span>
                ))}
            </div>
        </div>
    )
}
