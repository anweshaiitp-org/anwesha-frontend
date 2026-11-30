import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Input, cx } from '../Fest/ui'

export default function MemberPicker({ idPrefix, members, selected, onChange, max, describe, emptyText = 'No members to choose from.', disabled }) {
    const [query, setQuery] = useState('')

    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase()
        if (!needle) return members
        return members.filter((member) =>
            [member.full_name, member.email_id, member.anwesha_id].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle))
        )
    }, [members, query])

    const limitReached = Boolean(max) && selected.length >= max
    const allVisibleSelected = visible.length > 0 && visible.every((member) => selected.includes(member.member_id))

    const toggle = (memberId) => {
        if (selected.includes(memberId)) onChange(selected.filter((id) => id !== memberId))
        else if (!limitReached) onChange([...selected, memberId])
    }

    const toggleAll = () => {
        if (allVisibleSelected) {
            const visibleIds = new Set(visible.map((member) => member.member_id))
            onChange(selected.filter((id) => !visibleIds.has(id)))
            return
        }
        const next = [...selected]
        visible.forEach((member) => {
            if (!next.includes(member.member_id) && (!max || next.length < max)) next.push(member.member_id)
        })
        onChange(next)
    }

    if (members.length === 0) return <p className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-[#9c8aa8]">{emptyText}</p>

    return (
        <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                {members.length > 6 ? (
                    <div className="relative sm:w-64">
                        <label htmlFor={`${idPrefix}-search`} className="sr-only">Search members</label>
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9c8aa8]" aria-hidden="true" />
                        <Input id={`${idPrefix}-search`} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="py-2 pl-9" />
                    </div>
                ) : (
                    <span />
                )}
                <div className="flex items-center gap-3 text-xs text-[#c3b5cd]">
                    <span aria-live="polite">
                        {selected.length} selected{max ? ` (max ${max})` : ''}
                    </span>
                    <button type="button" onClick={toggleAll} disabled={disabled} className="font-semibold text-[#e7c165] hover:underline disabled:opacity-50">
                        {allVisibleSelected ? 'Clear' : max && visible.length > max ? `Select first ${max}` : 'Select all'}
                    </button>
                </div>
            </div>
            <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-[#241530] p-2" role="group" aria-label="Members">
                {visible.map((member) => {
                    const checked = selected.includes(member.member_id)
                    const blocked = !checked && limitReached
                    const inputId = `${idPrefix}-${member.member_id}`
                    return (
                        <li key={member.member_id}>
                            <label
                                htmlFor={inputId}
                                className={cx(
                                    'flex items-center gap-3 rounded-lg px-3 py-2 transition',
                                    checked ? 'bg-[rgba(212,175,78,0.1)]' : 'hover:bg-white/5',
                                    blocked || disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                                )}
                            >
                                <input
                                    id={inputId}
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggle(member.member_id)}
                                    disabled={blocked || disabled}
                                    className="h-4 w-4 shrink-0 accent-[#e7c165]"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-[#f3ecf7]">{member.full_name}</span>
                                    <span className="block truncate text-xs text-[#9c8aa8]">{describe ? describe(member) : member.email_id}</span>
                                </span>
                            </label>
                        </li>
                    )
                })}
                {visible.length === 0 && <li className="px-3 py-4 text-center text-sm text-[#9c8aa8]">No members match your search.</li>}
            </ul>
        </div>
    )
}
