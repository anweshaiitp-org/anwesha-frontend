import { Check, Lock } from 'lucide-react'
import { MY_WORKSHOPS_PATH, offeredModes, workshopDates } from '../../lib/workshops'
import { Button, ButtonLink, cx } from '../Fest/ui'
import Collapsible from '../ui/collapsible'
import ModePicker from './ModePicker'
import WorkshopPoster from './WorkshopPoster'
import { BODY_FONT, SUBTITLE_FONT } from './theme'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

// Only speak up when something needs the person's attention; the button already shows the normal state.
const notice = ({ state, selection, limit }) => {
    if (state === 'registered' || state === 'closed' || selection?.mode) return null
    if (selection) return 'Choose online or offline to continue.'
    if (state === 'full') return `You can pick up to ${plural(limit, 'workshop')}. Remove one to add this.`
    return null
}

function PosterTag({ state, selected }) {
    const base = 'inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-bold uppercase tracking-wider'
    if (state === 'registered') {
        return (
            <span className={cx(base, 'bg-white text-[#1a1020]')}>
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Registered
            </span>
        )
    }
    if (state === 'closed') {
        return (
            <span className={cx(base, 'bg-black/80 text-[#c9c2d0]')}>
                <Lock size={12} aria-hidden="true" />
                Closed
            </span>
        )
    }
    if (selected) {
        return (
            <span className={cx(base, 'bg-[#F2E279] text-[#1a1020]')}>
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Selected
            </span>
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
            Add workshop
        </Button>
    )
}

export default function WorkshopCard({ workshop, selection, registeredMode, state, limit, disabled, onPick, onToggle }) {
    const id = workshop.workshop_id
    const titleId = `workshop-${id}-title`
    const selected = Boolean(selection)
    const modes = offeredModes(workshop)
    const dates = workshopDates(workshop)
    const venue = String(workshop.venue || '').trim()
    const summary = String(workshop.summary || '').trim()
    const description = String(workshop.description || '').trim()
    const message = notice({ state, selection, limit })
    const pickerDisabled = disabled || state === 'registered' || state === 'closed' || (state === 'full' && !selected)
    const meta = [workshop.duration_label, modes.includes('OFFLINE') ? (venue ? `Offline at ${venue}` : 'Venue to be announced') : null].filter(Boolean)

    return (
        <li
            aria-labelledby={titleId}
            className={cx(
                'flex h-full flex-col overflow-hidden rounded-lg border bg-black/60 shadow-[0px_10px_10px_0px_rgba(0,0,0,0.15)] backdrop-blur-sm transition duration-300',
                selected ? 'border-[#F2E279] shadow-[0_0_0_1px_#F2E279,0_12px_40px_rgba(242,226,121,0.15)]' : 'border-white/10 hover:border-[#9333EA]'
            )}
        >
            {/* Poster with the name over a dark fade, like the event cards */}
            <WorkshopPoster workshop={workshop} showTitle={false} className={cx(state === 'closed' && 'grayscale')}>
                <span className="absolute left-3 top-3 z-10">
                    <PosterTag state={state} selected={selected} />
                </span>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 bg-[linear-gradient(to_top,rgba(0,0,0,0.85)_0%,rgba(0,0,0,0.55)_55%,transparent_100%)] px-4 pb-6 pt-20 text-center">
                    <h3 id={titleId} className={cx(SUBTITLE_FONT, 'text-2xl leading-tight text-white')}>
                        {workshop.title}
                    </h3>
                    <span className={cx(BODY_FONT, 'text-sm text-white/90')}>{dates || 'Dates to be announced'}</span>
                </span>
            </WorkshopPoster>

            <div className={cx(BODY_FONT, 'flex flex-1 flex-col gap-4 p-5')}>
                {meta.length > 0 && <p className="text-sm text-[#c9c2d0]">{meta.join(' · ')}</p>}
                {summary && <p className="line-clamp-3 text-sm leading-relaxed text-[#e6e2d8]">{summary}</p>}

                {description && description !== summary && (
                    <Collapsible
                        className="text-sm"
                        arrow={false}
                        triggerClassName="group text-[#F2E279] underline-offset-4 hover:underline"
                        title={
                            <>
                                <span className="group-data-[state=open]:hidden">Read more</span>
                                <span className="hidden group-data-[state=open]:inline">Show less</span>
                            </>
                        }
                    >
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-[#e6e2d8]">{description}</p>
                    </Collapsible>
                )}

                <div className="mt-auto space-y-3 pt-1 font-sans">
                    {modes.length > 0 && (
                        <ModePicker
                            name={`mode-${id}`}
                            workshop={workshop}
                            value={selection?.mode || (state === 'registered' ? registeredMode : '') || ''}
                            onChange={(mode) => onPick(workshop, mode)}
                            disabled={pickerDisabled}
                            invalid={selected && !selection.mode}
                            legend={modes.length > 1 ? 'Choose mode' : 'Mode'}
                            legendHidden
                        />
                    )}
                    {message && <p className="text-xs text-[#F2E279]">{message}</p>}
                    <CardAction state={state} selected={selected} title={workshop.title} disabled={disabled} onToggle={() => onToggle(workshop)} />
                </div>
            </div>
        </li>
    )
}
