import Link from 'next/link'
import { CalendarDays, MapPin, ShieldCheck, Users } from 'lucide-react'
import { formatDate, formatINR, formatTime } from '../../lib/fest'
import { Spinner, buttonClass } from './ui'

const teamSize = (event) => {
    if (!event.max_team_size || event.max_team_size === 1) return 'Solo'
    if (event.min_team_size === event.max_team_size) return `Team of ${event.max_team_size}`
    return `Team of ${event.min_team_size || 1}–${event.max_team_size}`
}

export const isRegistrationClosed = (event) => {
    if (event.is_active === false) return true
    const deadline = event.registration_deadline ? Date.parse(event.registration_deadline) : NaN
    return Number.isFinite(deadline) && Date.now() > deadline
}

export default function SubEventCard({ event, registering, disabled, onRegister }) {
    const title = (event.name || '').split('#')[0]
    const closed = isRegistrationClosed(event)
    const fee = Number(event.registration_fee) > 0 ? formatINR(event.registration_fee) : 'Free'
    const when = event.start_time ? `${formatDate(event.start_time)} · ${formatTime(event.start_time)}` : event.fest_day ? `Day ${event.fest_day}` : ''

    return (
        <li className="flex flex-col gap-4 rounded-2xl border border-[rgba(239,200,103,0.16)] bg-white/[0.04] p-5">
            <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-[#f8f0df]">{title}</h3>
                <span className="shrink-0 rounded-full bg-[rgba(239,200,103,0.12)] px-3 py-1 text-xs font-semibold text-[#efc867]">{fee}</span>
            </div>
            <ul className="space-y-1.5 text-sm text-[#b9adc9]">
                {when && (
                    <li className="flex items-center gap-2">
                        <CalendarDays size={15} aria-hidden="true" />
                        {when}
                    </li>
                )}
                {event.venue && (
                    <li className="flex items-center gap-2">
                        <MapPin size={15} aria-hidden="true" />
                        {event.venue}
                    </li>
                )}
                <li className="flex items-center gap-2">
                    <Users size={15} aria-hidden="true" />
                    {teamSize(event)}
                </li>
                {event.require_aadhar && (
                    <li className="flex items-center gap-2">
                        <ShieldCheck size={15} aria-hidden="true" />
                        Aadhaar card and college ID required
                    </li>
                )}
            </ul>
            <div className="mt-auto flex flex-col gap-2 sm:flex-row">
                <Link href={`/events/${encodeURIComponent(event.id)}`} className={buttonClass('secondary', 'md', 'flex-1')}>
                    Details
                </Link>
                {event.registration_link ? (
                    <a href={event.registration_link} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md', 'flex-1')}>
                        Register
                    </a>
                ) : (
                    <button
                        type="button"
                        className={buttonClass('primary', 'md', 'flex-1')}
                        onClick={() => onRegister(event)}
                        disabled={closed || disabled}
                        aria-label={closed ? `${title}: registration closed` : `Register for ${title}`}
                    >
                        {registering && <Spinner />}
                        {closed ? 'Registration closed' : registering ? 'Registering…' : 'Register'}
                    </button>
                )}
            </div>
        </li>
    )
}
