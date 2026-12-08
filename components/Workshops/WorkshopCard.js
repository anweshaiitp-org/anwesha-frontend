import { CalendarDays, Check, Clock, Lock, MapPin, Plus } from 'lucide-react'
import { MY_WORKSHOPS_PATH, feeFor, feeLabel, modeLabel, offeredModes, workshopDates } from '../../lib/workshops'
import { GlassCard } from '../Fest/festive'
import { Badge, Button, ButtonLink, cx } from '../Fest/ui'
import ModePicker from './ModePicker'
import WorkshopPoster from './WorkshopPoster'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const statusLine = ({ state, selection, workshop, limit }) => {
    const modes = offeredModes(workshop)
    if (state === 'registered') return { tone: 'text-emerald-300', text: 'You are registered for this workshop.' }
    if (state === 'closed') return { tone: 'text-[#9c8aa8]', text: 'Registrations for this workshop are closed.' }
    if (selection?.mode) return { tone: 'text-emerald-300', text: `Added · ${modeLabel(selection.mode)} · ${feeLabel(feeFor(workshop, selection.mode))}` }
    if (selection) return { tone: 'text-amber-200', text: 'Choose online or offline to continue.' }
    if (state === 'full') return { tone: 'text-amber-200', text: `You can pick up to ${plural(limit, 'workshop')}. Remove one to add this.` }
    if (modes.length > 1) return { tone: 'text-[#a998b5]', text: 'Pick online or offline to add it.' }
    return { tone: 'text-[#a998b5]', text: `${modeLabel(modes[0])} only` }
}

function Meta({ icon: Icon, children }) {
    return (
        <li className="flex items-start gap-2">
            <Icon size={16} className="mt-0.5 shrink-0 text-[#e7c165]" aria-hidden="true" />
            <span className="min-w-0">{children}</span>
        </li>
    )
}

function PosterBadge({ state, selected }) {
    if (state === 'registered') {
        return (
            <Badge tone="success" className="bg-emerald-950/80 backdrop-blur">
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Registered
            </Badge>
        )
    }
    if (state === 'closed') {
        return (
            <Badge tone="muted" className="bg-black/70 text-[#e9ddf0] backdrop-blur">
                <Lock size={12} aria-hidden="true" />
                Registrations closed
            </Badge>
        )
    }
    if (selected) {
        return (
            <Badge tone="gold" className="bg-[#1c1023]/85 backdrop-blur">
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Selected
            </Badge>
        )
    }
    return null
}

function CardAction({ state, selected, title, disabled, onToggle }) {
    if (state === 'registered') {
        return (
            <ButtonLink href={MY_WORKSHOPS_PATH} variant="secondary" className="w-full">
                View in My Workshops
            </ButtonLink>
        )
    }
    if (state === 'closed') {
        return (
            <Button variant="secondary" className="w-full" disabled>
                Registrations closed
            </Button>
        )
    }
    if (selected) {
        return (
            <Button variant="secondary" className="w-full" onClick={onToggle} disabled={disabled} aria-label={`Remove ${title} from your selection`}>
                Remove
            </Button>
        )
    }
    if (state === 'full') {
        return (
            <Button variant="secondary" className="w-full" disabled>
                Selection limit reached
            </Button>
        )
    }
    return (
        <Button className="w-full" onClick={onToggle} disabled={disabled} aria-label={`Add workshop: ${title}`}>
            <Plus size={16} aria-hidden="true" />
            Add workshop
        </Button>
    )
}

export default function WorkshopCard({ workshop, selection, registeredMode, state, limit, disabled, onPick, onToggle, index = 0 }) {
    const id = workshop.workshop_id
    const titleId = `workshop-${id}-title`
    const selected = Boolean(selection)
    const modes = offeredModes(workshop)
    const dates = workshopDates(workshop)
    const venue = String(workshop.venue || '').trim()
    const summary = String(workshop.summary || '').trim()
    const description = String(workshop.description || '').trim()
    const status = statusLine({ state, selection, workshop, limit })
    const pickerDisabled = disabled || state === 'registered' || state === 'closed' || (state === 'full' && !selected)

    return (
        <GlassCard
            as="li"
            aria-labelledby={titleId}
            className={cx(
                'flex h-full flex-col overflow-hidden motion-safe:animate-rise-in motion-safe:transition motion-safe:duration-300',
                selected
                    ? 'border-[#e7c165] shadow-[0_0_0_1px_#e7c165,0_24px_50px_rgba(212,175,78,0.18)]'
                    : 'hover:border-[rgba(242,226,121,0.5)]'
            )}
            style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
        >
            <WorkshopPoster workshop={workshop} className={cx('border-b border-[rgba(231,193,101,0.18)]', state === 'closed' && 'opacity-70 grayscale')}>
                <span className="absolute left-3 top-3 z-10 flex flex-wrap gap-2">
                    <PosterBadge state={state} selected={selected} />
                </span>
            </WorkshopPoster>

            <div className="flex flex-1 flex-col gap-4 p-5">
                <div>
                    <h3 id={titleId} className="font-display text-2xl leading-tight text-[#f7f0fa]">
                        {workshop.title}
                    </h3>
                    {summary && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#c3b5cd]">{summary}</p>}
                </div>

                <ul className="space-y-1.5 text-sm text-[#e9ddf0]">
                    <Meta icon={CalendarDays}>{dates || 'Dates to be announced'}</Meta>
                    {workshop.duration_label && <Meta icon={Clock}>{workshop.duration_label}</Meta>}
                    {modes.includes('OFFLINE') && <Meta icon={MapPin}>{venue ? `Offline at ${venue}` : 'Offline venue to be announced'}</Meta>}
                </ul>

                {description && description !== summary && (
                    <details className="group rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                        <summary className="cursor-pointer list-none font-semibold text-[#e7c165] outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165] [&::-webkit-details-marker]:hidden">
                            <span className="group-open:hidden">About this workshop</span>
                            <span className="hidden group-open:inline">Hide details</span>
                        </summary>
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-[#c3b5cd]">{description}</p>
                    </details>
                )}

                <div className="mt-auto space-y-3">
                    {modes.length > 0 && (
                        <ModePicker
                            name={`mode-${id}`}
                            workshop={workshop}
                            value={selection?.mode || (state === 'registered' ? registeredMode : '') || ''}
                            onChange={(mode) => onPick(workshop, mode)}
                            disabled={pickerDisabled}
                            invalid={selected && !selection.mode}
                            legend={modes.length > 1 ? 'Choose mode' : 'Mode'}
                        />
                    )}
                    <p className={cx('min-h-[2rem] text-xs leading-4', status.tone)}>{status.text}</p>
                    <CardAction state={state} selected={selected} title={workshop.title} disabled={disabled} onToggle={() => onToggle(workshop)} />
                </div>
            </div>
        </GlassCard>
    )
}
