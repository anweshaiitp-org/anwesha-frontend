import { useMemo, useState } from 'react'
import { Copy, FileUp, Pencil, Search, Trash2, Upload, UserPlus } from 'lucide-react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { MEMBER_STATUS, festErrorMessage, genderLabel, passName, stayName } from '../../lib/fest'
import { cleanEmail, personFromProfile } from '../../lib/person'
import AadharUploadModal from '../Fest/AadharUploadModal'
import ConfirmDialog from '../Fest/ConfirmDialog'
import { Alert, Badge, Button, EmptyState, Input, Select, cx } from '../Fest/ui'
import CsvImportModal from './CsvImportModal'
import MemberFormModal from './MemberFormModal'

const FILTERS = [
    { value: 'ACTIVE', label: 'All members' },
    { value: 'DRAFT', label: 'Drafts' },
    { value: 'PENDING', label: 'Checkout pending' },
    { value: 'REGISTERED', label: 'Registered' },
    { value: 'CANCELLED', label: 'Cancelled' },
]

function StatusBadge({ status }) {
    const copy = MEMBER_STATUS[status] || { label: status, tone: 'neutral' }
    return <Badge tone={copy.tone}>{copy.label}</Badge>
}

function AadharCell({ member, onUpload, editable }) {
    if (member.aadhar_uploaded) return <Badge tone="success">Uploaded</Badge>
    if (!editable) return <Badge tone="warning">Missing</Badge>
    return (
        <Button variant="secondary" size="sm" onClick={() => onUpload(member)}>
            <Upload size={13} aria-hidden="true" />
            Upload
        </Button>
    )
}

function MemberActions({ member, disabled, onEdit, onDelete }) {
    if (member.status !== 'DRAFT') return <span className="text-xs text-[#7d6c89]">Locked</span>
    return (
        <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(member)} disabled={disabled} aria-label={`Edit ${member.full_name}`}>
                <Pencil size={14} aria-hidden="true" />
                <span className="hidden lg:inline">Edit</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete(member)} disabled={disabled} aria-label={`Remove ${member.full_name}`} className="text-red-300 hover:text-red-200">
                <Trash2 size={14} aria-hidden="true" />
                <span className="hidden lg:inline">Remove</span>
            </Button>
        </div>
    )
}

export default function MembersTab({ formId, form, catalog, members, profile, reload }) {
    const [query, setQuery] = useState('')
    const [filter, setFilter] = useState('ACTIVE')
    const [editor, setEditor] = useState(null)
    const [csvOpen, setCsvOpen] = useState(false)
    const [removing, setRemoving] = useState(null)
    const [removeBusy, setRemoveBusy] = useState(false)
    const [aadharMember, setAadharMember] = useState(null)

    const closed = !form.is_open
    const atCapacity = Boolean(form.max_capacity) && (form.current_uses || 0) >= form.max_capacity
    const canAdd = !closed && !atCapacity

    const counts = useMemo(() => {
        const result = { DRAFT: 0, PENDING: 0, REGISTERED: 0, CANCELLED: 0 }
        members.forEach((member) => {
            result[member.status] = (result[member.status] || 0) + 1
        })
        return result
    }, [members])

    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase()
        return members.filter((member) => {
            if (filter === 'ACTIVE' ? member.status === 'CANCELLED' : member.status !== filter) return false
            if (!needle) return true
            return [member.full_name, member.email_id, member.phone_number, member.anwesha_id, member.college_id_number]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle))
        })
    }, [members, query, filter])

    const leaderEmail = cleanEmail(profile?.email_id)
    const selfAdded = Boolean(leaderEmail) && members.some((member) => member.status !== 'CANCELLED' && cleanEmail(member.email_id) === leaderEmail)

    const openAdd = () => setEditor({ mode: 'add', initial: null })
    const openAddSelf = () => setEditor({ mode: 'add', initial: personFromProfile(profile, form.target_college) })
    const openEdit = (member) => setEditor({ mode: 'edit', member })

    const handleSaved = (member, { created }) => {
        setEditor(null)
        toast.success(created ? `${member?.full_name || 'Member'} added as a draft.` : 'Member updated.')
        reload()
        if (created && form.require_aadhar && member && !member.aadhar_uploaded) setAadharMember(member)
    }

    const confirmRemove = async () => {
        if (!removing) return
        setRemoveBusy(true)
        const result = await api.del(`/portal/${encodeURIComponent(formId)}/members/${encodeURIComponent(removing.member_id)}`)
        setRemoveBusy(false)
        if (!result.ok) {
            toast.error(festErrorMessage(result))
            return
        }
        toast.success(`${removing.full_name} removed.`)
        setRemoving(null)
        reload()
    }

    const memberAadharUpload = (member) => ({
        requestUploadUrl: (contentType) =>
            api.get(`/portal/${encodeURIComponent(formId)}/members/${encodeURIComponent(member.member_id)}/aadhar-upload-url`, { query: { contentType } }),
        saveUpload: (payload) => api.put(`/portal/${encodeURIComponent(formId)}/members/${encodeURIComponent(member.member_id)}/aadhar`, payload),
    })

    const showAadhar = form.require_aadhar

    const copyJoinLink = async () => {
        const url = `${window.location.origin}/forms/${encodeURIComponent(formId)}`
        try {
            await navigator.clipboard.writeText(url)
            toast.success('Member join link copied! Share it with your team members.')
        } catch {
            toast.info(`Share link: ${url}`)
        }
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap gap-2" aria-label="Member counts">
                <Badge tone="neutral">{counts.DRAFT} draft</Badge>
                <Badge tone="warning">{counts.PENDING} pending</Badge>
                <Badge tone="success">{counts.REGISTERED} registered</Badge>
                {form.max_capacity ? (
                    <Badge tone={atCapacity ? 'danger' : 'gold'}>
                        {form.current_uses || 0} of {form.max_capacity} slots used
                    </Badge>
                ) : null}
            </div>

            {closed && <Alert tone="warning">This registration is closed. Members can no longer be added or changed.</Alert>}
            {atCapacity && !closed && <Alert tone="warning">The member limit for this registration has been reached.</Alert>}

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row">
                    <label htmlFor="member-search" className="sr-only">Search members</label>
                    <div className="relative sm:w-72">
                        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9c8aa8]" aria-hidden="true" />
                        <Input id="member-search" type="search" placeholder="Search name, email, ID" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" />
                    </div>
                    <label htmlFor="member-filter" className="sr-only">Filter by status</label>
                    <Select id="member-filter" value={filter} onChange={(event) => setFilter(event.target.value)} className="sm:w-48">
                        {FILTERS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={copyJoinLink}>
                        <Copy size={16} aria-hidden="true" />
                        Copy join link
                    </Button>
                    {!selfAdded && (
                        <Button variant="secondary" onClick={openAddSelf} disabled={!canAdd}>
                            Add myself
                        </Button>
                    )}
                    <Button variant="secondary" onClick={() => setCsvOpen(true)} disabled={!canAdd}>
                        <FileUp size={16} aria-hidden="true" />
                        Import CSV
                    </Button>
                    <Button onClick={openAdd} disabled={!canAdd}>
                        <UserPlus size={16} aria-hidden="true" />
                        Add member
                    </Button>
                </div>
            </div>

            {members.length === 0 ? (
                <EmptyState
                    title="No members yet"
                    description="Add members one by one, add yourself, or import a CSV for large groups. Members stay as drafts until you check them out."
                    action={
                        <Button onClick={openAdd} disabled={!canAdd}>
                            <UserPlus size={16} aria-hidden="true" />
                            Add the first member
                        </Button>
                    }
                />
            ) : visible.length === 0 ? (
                <EmptyState title="No matching members" description="Try a different search or filter." />
            ) : (
                <>
                    <div className="hidden overflow-x-auto rounded-2xl border border-white/10 md:block">
                        <table className="w-full text-left text-sm">
                            <caption className="sr-only">Members in this registration</caption>
                            <thead className="bg-[#241530] text-xs uppercase tracking-wider text-[#9c8aa8]">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Member</th>
                                    <th scope="col" className="px-4 py-3">Pass</th>
                                    <th scope="col" className="px-4 py-3">Stay</th>
                                    <th scope="col" className="px-4 py-3">College ID</th>
                                    {showAadhar && <th scope="col" className="px-4 py-3">Aadhaar</th>}
                                    <th scope="col" className="px-4 py-3">Status</th>
                                    <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {visible.map((member) => (
                                    <tr key={member.member_id} className={cx(member.status === 'CANCELLED' && 'opacity-60')}>
                                        <td className="px-4 py-3 align-top">
                                            <p className="font-semibold text-[#f3ecf7]">{member.full_name}</p>
                                            <p className="text-xs text-[#9c8aa8]">{member.email_id}</p>
                                            <p className="text-xs text-[#9c8aa8]">
                                                {member.phone_number} · {genderLabel(member.gender)}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3 align-top text-[#e9ddf0]">{passName(member.pass_tier)}</td>
                                        <td className="px-4 py-3 align-top text-[#e9ddf0]">{member.accommodation_variant ? stayName(member.accommodation_variant) : '—'}</td>
                                        <td className="px-4 py-3 align-top">
                                            {member.college_id_uploaded ? <Badge tone="success">Uploaded</Badge> : <Badge tone="muted">Not uploaded</Badge>}
                                        </td>
                                        {showAadhar && (
                                            <td className="px-4 py-3 align-top">
                                                <AadharCell member={member} onUpload={setAadharMember} editable={member.status !== 'CANCELLED'} />
                                            </td>
                                        )}
                                        <td className="px-4 py-3 align-top">
                                            <StatusBadge status={member.status} />
                                            {member.anwesha_id && <p className="mt-1 font-mono text-xs text-[#9c8aa8]">{member.anwesha_id}</p>}
                                        </td>
                                        <td className="px-4 py-3 text-right align-top">
                                            <MemberActions member={member} disabled={closed} onEdit={openEdit} onDelete={setRemoving} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <ul className="space-y-3 md:hidden">
                        {visible.map((member) => (
                            <li key={member.member_id} className={cx('rounded-2xl border border-white/10 bg-[#241530] p-4', member.status === 'CANCELLED' && 'opacity-60')}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-semibold text-[#f3ecf7]">{member.full_name}</p>
                                        <p className="truncate text-xs text-[#9c8aa8]">{member.email_id}</p>
                                    </div>
                                    <StatusBadge status={member.status} />
                                </div>
                                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                    <div>
                                        <dt className="text-[#9c8aa8]">Pass</dt>
                                        <dd className="text-[#e9ddf0]">{passName(member.pass_tier)}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[#9c8aa8]">Stay</dt>
                                        <dd className="text-[#e9ddf0]">{member.accommodation_variant ? stayName(member.accommodation_variant) : 'None'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[#9c8aa8]">College ID</dt>
                                        <dd className="text-[#e9ddf0]">{member.college_id_uploaded ? 'Uploaded' : 'Not uploaded'}</dd>
                                    </div>
                                    {member.anwesha_id && (
                                        <div>
                                            <dt className="text-[#9c8aa8]">Anwesha ID</dt>
                                            <dd className="font-mono text-[#e9ddf0]">{member.anwesha_id}</dd>
                                        </div>
                                    )}
                                </dl>
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                    {showAadhar ? <AadharCell member={member} onUpload={setAadharMember} editable={member.status !== 'CANCELLED'} /> : <span />}
                                    <MemberActions member={member} disabled={closed} onEdit={openEdit} onDelete={setRemoving} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}

            <MemberFormModal
                open={Boolean(editor)}
                mode={editor?.mode}
                member={editor?.member}
                initial={editor?.initial}
                formId={formId}
                form={form}
                catalog={catalog}
                members={members}
                onClose={() => setEditor(null)}
                onSaved={handleSaved}
            />

            <CsvImportModal
                open={csvOpen}
                onClose={() => setCsvOpen(false)}
                formId={formId}
                form={form}
                catalog={catalog}
                members={members}
                onImported={(count) => {
                    toast.success(`${count} member${count === 1 ? '' : 's'} imported.`)
                    reload()
                }}
            />

            <ConfirmDialog
                open={Boolean(removing)}
                title="Remove member?"
                confirmLabel="Remove"
                busy={removeBusy}
                onConfirm={confirmRemove}
                onCancel={() => setRemoving(null)}
            >
                {removing?.full_name} ({removing?.email_id}) will be removed from this registration. You can add them again later.
            </ConfirmDialog>

            <AadharUploadModal
                open={Boolean(aadharMember)}
                onClose={() => setAadharMember(null)}
                onUploaded={() => {
                    toast.success(`Aadhaar saved for ${aadharMember?.full_name}.`)
                    setAadharMember(null)
                    reload()
                }}
                title={`Aadhaar card for ${aadharMember?.full_name || 'member'}`}
                description="Upload the member's Aadhaar card. It is required for this registration."
                numberRequired={!aadharMember?.aadhar_number}
                initialNumber={aadharMember?.aadhar_number || ''}
                {...(aadharMember ? memberAadharUpload(aadharMember) : {})}
            />
        </div>
    )
}
