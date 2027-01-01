import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { api } from '../../lib/api'
import { formatDateTime } from '../../lib/fest'
import { Select } from '../Fest/controls'
import { Alert, Badge, EmptyState, ErrorBlock, Input, LoadingBlock, cx } from '../Fest/ui'
import EventManager, { isSoloEvent } from './EventManager'

const sizeLabel = (event) => {
    if (isSoloEvent(event)) return 'Solo'
    const min = Number(event.min_team_size || 1)
    const max = Number(event.max_team_size || 1)
    return min === max ? `Team of ${max}` : `Team of ${min}–${max}`
}

function EventRow({ event, expanded, onToggle, count, children }) {
    const panelId = `event-panel-${event.id}`
    return (
        <li className="overflow-hidden rounded-2xl border border-white/10 bg-[#241530]">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={expanded}
                aria-controls={panelId}
                className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition hover:bg-white/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#e7c165] sm:px-5"
            >
                <span className="min-w-0">
                    <span className="block font-semibold text-[#f3ecf7]">{(event.name || '').split('#')[0]}</span>
                    <span className="mt-1 block text-xs text-[#9c8aa8]">
                        {[event.fest_day ? `Day ${event.fest_day}` : null, event.start_time ? formatDateTime(event.start_time) : null, event.venue, sizeLabel(event)]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                    {count > 0 && <Badge tone="success">{count} in</Badge>}
                    {!event.registration_open && <Badge tone="muted">Closed</Badge>}
                    {event.require_aadhar && <Badge tone="warning">Aadhaar and college ID</Badge>}
                    <ChevronDown size={18} className={cx('text-[#c3b5cd] transition', expanded && 'rotate-180')} aria-hidden="true" />
                </span>
            </button>
            {expanded && (
                <div id={panelId} className="border-t border-white/10 px-4 py-5 sm:px-5">
                    {children}
                </div>
            )}
        </li>
    )
}

const groupEvents = (events) => {
    const parents = events.filter((event) => event.is_parent)
    const parentIds = new Set(parents.map((event) => event.id))
    const children = {}
    const standalone = []
    events.forEach((event) => {
        if (event.is_parent) return
        if (event.parent_event_id && parentIds.has(event.parent_event_id)) {
            children[event.parent_event_id] = [...(children[event.parent_event_id] || []), event]
        } else {
            standalone.push(event)
        }
    })
    const groups = parents
        .map((parent) => ({ key: parent.id, title: (parent.name || '').split('#')[0], events: children[parent.id] || [] }))
        .filter((group) => group.events.length > 0)
    if (standalone.length) groups.push({ key: 'standalone', title: groups.length ? 'Other events' : 'Events', events: standalone })
    return groups
}

export default function EventsTab({ formId, form, members }) {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [expanded, setExpanded] = useState('')
    const [query, setQuery] = useState('')
    const [day, setDay] = useState('')

    const load = useCallback(async () => {
        setError('')
        const result = await api.get(`/portal/${encodeURIComponent(formId)}/events`)
        if (result.ok) setData(result.data)
        else setError(result.message)
        setLoading(false)
    }, [formId])

    useEffect(() => {
        load()
    }, [load])

    const registeredMembers = useMemo(() => members.filter((member) => member.status === 'REGISTERED'), [members])
    const events = useMemo(() => data?.events || [], [data])
    const soloRegistrations = useMemo(() => data?.solo_registrations || [], [data])
    const teams = useMemo(() => data?.teams || [], [data])

    const counts = useMemo(() => {
        const result = {}
        soloRegistrations.forEach((entry) => {
            result[entry.event_id] = (result[entry.event_id] || 0) + 1
        })
        teams.forEach((team) => {
            result[team.event_id] = (result[team.event_id] || 0) + (team.member_ids?.length || 0)
        })
        return result
    }, [soloRegistrations, teams])

    const groups = useMemo(() => {
        const needle = query.trim().toLowerCase()
        const filtered = events.filter((event) => {
            if (event.is_parent) return true
            if (day && String(event.fest_day) !== day) return false
            if (!needle) return true
            const parent = events.find((entry) => entry.id === event.parent_event_id)
            return [event.name, event.venue, parent?.name].filter(Boolean).some((value) => value.toLowerCase().includes(needle))
        })
        return groupEvents(filtered)
    }, [events, query, day])

    useEffect(() => {
        if (form.form_type === 'GROUP' && events.length === 1) setExpanded(events[0].id)
    }, [form.form_type, events])

    if (loading) return <LoadingBlock label="Loading events…" />
    if (error) return <ErrorBlock title="Could not load events" message={error} onRetry={load} />

    const intro =
        form.form_type === 'CONTINGENT'
            ? 'Register your members for any event for free. Solo events take many members at once; for team events, build each team and pick its leader.'
            : 'Your group is registered for this event. For team events, build the teams here.'

    return (
        <div className="space-y-5">
            <p className="text-sm text-[#c3b5cd]">{intro}</p>

            {registeredMembers.length === 0 && (
                <Alert tone="info">
                    Only registered members can be put into events. Members become registered after their checkout is paid, or right away with pay later.
                </Alert>
            )}

            {form.form_type === 'CONTINGENT' && events.length > 6 && (
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative sm:w-72">
                        <label htmlFor="event-search" className="sr-only">Search events</label>
                        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9c8aa8]" aria-hidden="true" />
                        <Input id="event-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events" className="pl-9" />
                    </div>
                    <label htmlFor="event-day" className="sr-only">Filter by day</label>
                    <Select id="event-day" value={day} onChange={(event) => setDay(event.target.value)} wrapClassName="sm:w-40">
                        <option value="">All days</option>
                        <option value="1">Day 1</option>
                        <option value="2">Day 2</option>
                        <option value="3">Day 3</option>
                    </Select>
                </div>
            )}

            {groups.length === 0 ? (
                <EmptyState
                    title={events.length ? 'No events match' : 'No events available'}
                    description={events.length ? 'Try a different search or day.' : 'Events open for registration will show up here.'}
                />
            ) : (
                groups.map((group) => (
                    <section key={group.key} aria-labelledby={`group-${group.key}`} className="space-y-3">
                        {groups.length > 1 || group.key !== 'standalone' ? (
                            <h3 id={`group-${group.key}`} className="text-sm font-bold uppercase tracking-wider text-[#e7c165]">
                                {group.title}
                            </h3>
                        ) : (
                            <h3 id={`group-${group.key}`} className="sr-only">{group.title}</h3>
                        )}
                        <ul className="space-y-3">
                            {group.events.map((event) => (
                                <EventRow
                                    key={event.id}
                                    event={event}
                                    count={counts[event.id] || 0}
                                    expanded={expanded === event.id}
                                    onToggle={() => setExpanded((current) => (current === event.id ? '' : event.id))}
                                >
                                    <EventManager
                                        formId={formId}
                                        formType={form.form_type}
                                        event={event}
                                        registeredMembers={registeredMembers}
                                        soloRegistrations={soloRegistrations}
                                        teams={teams}
                                        onChanged={load}
                                    />
                                </EventRow>
                            ))}
                        </ul>
                    </section>
                ))
            )}
        </div>
    )
}
