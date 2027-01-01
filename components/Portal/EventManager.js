import { useMemo, useState } from 'react'
import { Crown, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { festErrorMessage } from '../../lib/fest'
import ConfirmDialog from '../Fest/ConfirmDialog'
import { Select } from '../Fest/controls'
import { Alert, Button, Field, Input } from '../Fest/ui'
import MemberPicker from './MemberPicker'

export const isSoloEvent = (event) => Number(event.min_team_size || 1) === 1 && Number(event.max_team_size || 1) === 1

function RemoveButton({ label, onClick, disabled }) {
    return (
        <Button variant="ghost" size="sm" onClick={onClick} disabled={disabled} aria-label={label} className="text-red-300 hover:text-red-200">
            <Trash2 size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Remove</span>
        </Button>
    )
}

function SoloManager({ formId, event, registered, eligible, autoRegistered, onChanged }) {
    const [selected, setSelected] = useState([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [removing, setRemoving] = useState(null)
    const [removeBusy, setRemoveBusy] = useState(false)

    const register = async () => {
        if (busy || selected.length === 0) return
        setBusy(true)
        setError('')
        const result = await api.post(`/portal/${encodeURIComponent(formId)}/events/solo`, { event_id: event.id, member_ids: selected })
        setBusy(false)
        if (!result.ok) {
            setError(festErrorMessage(result))
            return
        }
        const added = result.data.registered?.length || 0
        const already = result.data.already_registered?.length || 0
        toast.success(`${added} member(s) registered${already ? `, ${already} already were` : ''}.`)
        setSelected([])
        onChanged()
    }

    const confirmRemove = async () => {
        setRemoveBusy(true)
        const result = await api.del(`/portal/${encodeURIComponent(formId)}/events/${encodeURIComponent(event.id)}/solo/${encodeURIComponent(removing.member_id)}`)
        setRemoveBusy(false)
        if (!result.ok) {
            toast.error(festErrorMessage(result))
            return
        }
        toast.success(`${removing.full_name} removed from ${event.name}.`)
        setRemoving(null)
        onChanged()
    }

    return (
        <div className="space-y-5">
            <div>
                <h4 className="mb-2 text-sm font-semibold text-[#f3ecf7]">Registered ({registered.length})</h4>
                {registered.length === 0 ? (
                    <p className="text-sm text-[#9c8aa8]">Nobody from your list is registered yet.</p>
                ) : (
                    <ul className="divide-y divide-white/5 rounded-xl border border-white/10">
                        {registered.map((member) => (
                            <li key={member.member_id} className="flex items-center justify-between gap-3 px-3 py-2">
                                <span className="min-w-0">
                                    <span className="block truncate text-sm text-[#f3ecf7]">{member.full_name}</span>
                                    <span className="block truncate font-mono text-xs text-[#9c8aa8]">{member.anwesha_id}</span>
                                </span>
                                {!autoRegistered && <RemoveButton label={`Remove ${member.full_name}`} onClick={() => setRemoving(member)} />}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {autoRegistered ? (
                <Alert tone="info">Group members are registered for this event automatically once their checkout is paid.</Alert>
            ) : event.registration_open ? (
                <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-[#f3ecf7]">Add members</h4>
                    <MemberPicker
                        idPrefix={`solo-${event.id}`}
                        members={eligible}
                        selected={selected}
                        onChange={setSelected}
                        disabled={busy}
                        emptyText="Every registered member is already in this event."
                    />
                    {error && <Alert tone="danger">{error}</Alert>}
                    <Button onClick={register} disabled={selected.length === 0} loading={busy} loadingLabel="Registering…">
                        Register {selected.length || ''} member{selected.length === 1 ? '' : 's'}
                    </Button>
                </div>
            ) : (
                <Alert tone="warning">{event.closed_reason || 'Registration is closed for this event.'}</Alert>
            )}

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove from event?"
                confirmLabel="Remove"
                busy={removeBusy}
                onConfirm={confirmRemove}
                onCancel={() => setRemoving(null)}
            >
                {removing?.full_name} will no longer be registered for {event.name}.
            </ConfirmDialog>
        </div>
    )
}

function TeamManager({ formId, event, teams, memberById, eligible, onChanged }) {
    const [teamName, setTeamName] = useState('')
    const [leaderId, setLeaderId] = useState('')
    const [selected, setSelected] = useState([])
    const [errors, setErrors] = useState({})
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const [removing, setRemoving] = useState(null)
    const [removeBusy, setRemoveBusy] = useState(false)

    const min = Number(event.min_team_size || 1)
    const max = Number(event.max_team_size || 1)
    const others = useMemo(() => eligible.filter((member) => member.member_id !== leaderId), [eligible, leaderId])
    const memberIds = selected.filter((id) => id !== leaderId)
    const size = (leaderId ? 1 : 0) + memberIds.length

    const submit = async (formEvent) => {
        formEvent.preventDefault()
        if (busy) return
        const nextErrors = {}
        if (teamName.trim().length < 2) nextErrors.teamName = 'Team name must be at least 2 characters.'
        if (!leaderId) nextErrors.leader = 'Choose the team leader.'
        if (size < min || size > max) nextErrors.members = `A team needs ${min === max ? min : `${min} to ${max}`} people including the leader. You have ${size}.`
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length) return

        setBusy(true)
        setError('')
        const result = await api.post(`/portal/${encodeURIComponent(formId)}/teams`, {
            event_id: event.id,
            team_name: teamName.trim(),
            leader_member_id: leaderId,
            member_ids: memberIds.length ? memberIds : [leaderId],
        })
        setBusy(false)
        if (!result.ok) {
            setError(festErrorMessage(result))
            return
        }
        toast.success(`Team ${teamName.trim()} registered for ${event.name}.`)
        setTeamName('')
        setLeaderId('')
        setSelected([])
        onChanged()
    }

    const confirmRemove = async () => {
        setRemoveBusy(true)
        const result = await api.del(`/portal/${encodeURIComponent(formId)}/teams/${encodeURIComponent(removing.team_id)}`)
        setRemoveBusy(false)
        if (!result.ok) {
            toast.error(festErrorMessage(result))
            return
        }
        toast.success(`Team ${removing.team_name} removed.`)
        setRemoving(null)
        onChanged()
    }

    const prefix = `team-${event.id}`

    return (
        <div className="space-y-5">
            <div>
                <h4 className="mb-2 text-sm font-semibold text-[#f3ecf7]">Teams ({teams.length})</h4>
                {teams.length === 0 ? (
                    <p className="text-sm text-[#9c8aa8]">No teams yet.</p>
                ) : (
                    <ul className="space-y-2">
                        {teams.map((team) => (
                            <li key={team.team_id} className="flex flex-col gap-2 rounded-xl border border-white/10 px-3 py-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <p className="font-semibold text-[#f3ecf7]">{team.team_name}</p>
                                    <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#c3b5cd]">
                                        {(team.member_ids || []).map((id) => (
                                            <li key={id} className="inline-flex items-center gap-1">
                                                {id === team.leader_member_id && <Crown size={12} className="text-[#e7c165]" aria-hidden="true" />}
                                                {memberById.get(id)?.full_name || id}
                                                {id === team.leader_member_id && <span className="sr-only">(team leader)</span>}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <RemoveButton label={`Remove team ${team.team_name}`} onClick={() => setRemoving(team)} />
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {event.registration_open ? (
                <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-[rgba(212,175,78,0.2)] p-4">
                    <h4 className="text-sm font-semibold text-[#f3ecf7]">Create a team</h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id={`${prefix}-name`} label="Team name" required error={errors.teamName}>
                            <Input id={`${prefix}-name`} value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={50} error={errors.teamName} disabled={busy} />
                        </Field>
                        <Field id={`${prefix}-leader`} label="Team leader" required error={errors.leader}>
                            <Select
                                id={`${prefix}-leader`}
                                value={leaderId}
                                onChange={(e) => {
                                    setLeaderId(e.target.value)
                                    setSelected((current) => current.filter((id) => id !== e.target.value))
                                }}
                                error={errors.leader}
                                disabled={busy || eligible.length === 0}
                            >
                                <option value="">Choose a leader</option>
                                {eligible.map((member) => (
                                    <option key={member.member_id} value={member.member_id}>
                                        {member.full_name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>
                    {max > 1 && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">
                                Other members <span className="normal-case tracking-normal text-[#9c8aa8]">({size} of {min === max ? max : `${min}–${max}`} including leader)</span>
                            </p>
                            <MemberPicker
                                idPrefix={`${prefix}-members`}
                                members={others}
                                selected={memberIds}
                                onChange={setSelected}
                                max={Math.max(0, max - 1)}
                                disabled={busy}
                                emptyText="No other registered members are free for this event."
                            />
                            {errors.members && <p role="alert" className="text-xs font-medium text-red-300">{errors.members}</p>}
                        </div>
                    )}
                    {error && <Alert tone="danger">{error}</Alert>}
                    <Button type="submit" loading={busy} loadingLabel="Creating team…" disabled={eligible.length === 0}>
                        Create team
                    </Button>
                </form>
            ) : (
                <Alert tone="warning">{event.closed_reason || 'Registration is closed for this event.'}</Alert>
            )}

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove this team?"
                confirmLabel="Remove team"
                busy={removeBusy}
                onConfirm={confirmRemove}
                onCancel={() => setRemoving(null)}
            >
                Team {removing?.team_name} and its members will be removed from {event.name}.
            </ConfirmDialog>
        </div>
    )
}

export default function EventManager({ formId, formType, event, registeredMembers, soloRegistrations, teams, onChanged }) {
    const memberById = useMemo(() => new Map(registeredMembers.map((member) => [member.member_id, member])), [registeredMembers])

    if (isSoloEvent(event)) {
        const registeredIds = new Set(soloRegistrations.filter((entry) => entry.event_id === event.id).map((entry) => entry.member_id))
        const registered = registeredMembers.filter((member) => registeredIds.has(member.member_id))
        const eligible = registeredMembers.filter((member) => !registeredIds.has(member.member_id))
        return (
            <SoloManager
                formId={formId}
                event={event}
                registered={registered}
                eligible={eligible}
                autoRegistered={formType === 'GROUP'}
                onChanged={onChanged}
            />
        )
    }

    const eventTeams = teams.filter((team) => team.event_id === event.id)
    const taken = new Set(eventTeams.flatMap((team) => team.member_ids || []))
    const eligible = registeredMembers.filter((member) => !taken.has(member.member_id))
    return <TeamManager formId={formId} event={event} teams={eventTeams} memberById={memberById} eligible={eligible} onChanged={onChanged} />
}
