import { useEffect, useState } from 'react'
import { fetchCaLeaderboard } from '../../lib/campusAmbassador'
import { EmptyState, ErrorBlock, LoadingBlock, Panel, SectionHeading, cx } from '../Fest/ui'

const TYPES = [
    { id: 'global', label: 'Ambassadors' },
    { id: 'college', label: 'Colleges' },
    { id: 'state', label: 'States' },
]

export default function Leaderboard({ highlightUserId, limit }) {
    const [type, setType] = useState('global')
    const [state, setState] = useState({ type: null, rows: [], error: '' })
    const [tick, setTick] = useState(0)

    useEffect(() => {
        let active = true
        fetchCaLeaderboard(type).then((res) => {
            if (!active) return
            setState(res.ok ? { type, rows: res.data.leaderboard || [], error: '' } : { type, rows: [], error: res.message })
        })
        return () => {
            active = false
        }
    }, [type, tick])

    const loading = state.type !== type
    const rows = limit ? state.rows.slice(0, limit) : state.rows

    return (
        <Panel>
            <SectionHeading
                title="Leaderboard"
                action={
                    <div className="flex gap-2">
                        {TYPES.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setType(t.id)}
                                aria-pressed={type === t.id}
                                className={cx(
                                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                                    type === t.id ? 'bg-[#e7c165] text-[#1c1023]' : 'text-[#c3b5cd] hover:bg-white/5'
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                }
            />
            {loading ? (
                <LoadingBlock label="Loading leaderboard…" />
            ) : state.error ? (
                <ErrorBlock message={state.error} onRetry={() => setTick((t) => t + 1)} />
            ) : rows.length === 0 ? (
                <EmptyState title="No ambassadors on the board yet" description="Be the first to score." />
            ) : (
                <ol className="divide-y divide-white/5">
                    {rows.map((r) => {
                        const mine = type === 'global' && highlightUserId && r.user_id === highlightUserId
                        const name = type === 'global' ? r.name : type === 'college' ? r.college_name : r.state
                        const sub = type === 'global' ? `${r.college_name}, ${r.state}` : `${r.ambassadors_count} ambassador${r.ambassadors_count === 1 ? '' : 's'}`
                        return (
                            <li key={`${r.rank}-${r.user_id || name}`} className={cx('flex items-center gap-4 px-2 py-3', mine && 'rounded-xl bg-[rgba(212,175,78,0.1)]')}>
                                <span className="w-8 text-center text-lg font-bold tabular-nums text-[#e7c165]">{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold text-[#f3ecf7]">
                                        {name}
                                        {mine && <span className="ml-2 text-xs font-normal text-[#e7c165]">(you)</span>}
                                    </p>
                                    <p className="truncate text-xs text-[#9c8aa8]">{sub}</p>
                                </div>
                                <span className="font-bold tabular-nums text-[#f3ecf7]">{(r.points || 0).toLocaleString('en-IN')}</span>
                            </li>
                        )
                    })}
                </ol>
            )}
        </Panel>
    )
}
