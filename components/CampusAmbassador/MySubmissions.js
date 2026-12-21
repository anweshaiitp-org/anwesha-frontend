import { OFFLINE_TYPES, PLATFORMS, SPONSOR_STATUS_LABELS, STATUS_TONES, formatDate, labelFor } from '../../lib/campusAmbassador'
import { Badge, EmptyState, Panel, SectionHeading } from '../Fest/ui'

const statusLabel = (s) => SPONSOR_STATUS_LABELS[s] || s.charAt(0) + s.slice(1).toLowerCase()

function Row({ title, subtitle, href, status, points, date }) {
    return (
        <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <p className="font-semibold text-[#f3ecf7]">{title}</p>
                <p className="truncate text-xs text-[#9c8aa8]">
                    {date}
                    {subtitle && ` · ${subtitle}`}
                    {href && (
                        <>
                            {' · '}
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#e7c165] hover:underline">
                                View proof
                            </a>
                        </>
                    )}
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
                <Badge tone={STATUS_TONES[status] || 'neutral'}>{statusLabel(status)}</Badge>
                <span className="w-16 text-right text-sm font-bold tabular-nums text-[#e7c165]">{points || 0} pts</span>
            </div>
        </li>
    )
}

export default function MySubmissions({ submissions }) {
    const { social = [], offline = [], sponsor = [] } = submissions || {}
    const total = social.length + offline.length + sponsor.length

    return (
        <Panel>
            <SectionHeading title="Your submissions" description="Track what is pending and what has been approved." />
            {total === 0 ? (
                <EmptyState title="Nothing submitted yet" description="Post about Anwesha, put up posters or bring in a sponsor, then submit it here." />
            ) : (
                <div className="space-y-6">
                    {[
                        ['Social media', social.map((s) => ({ key: s.submission_id, title: labelFor(PLATFORMS, s.platform), href: s.proof_url, ...s }))],
                        ['Offline publicity', offline.map((s) => ({ key: s.submission_id, title: labelFor(OFFLINE_TYPES, s.activity_type), href: s.proof_url, ...s }))],
                        ['Sponsor leads', sponsor.map((s) => ({ key: s.lead_id, title: s.sponsor_name, subtitle: s.contact_person, ...s }))],
                    ]
                        .filter(([, items]) => items.length)
                        .map(([heading, items]) => (
                            <div key={heading}>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">
                                    {heading} ({items.length})
                                </h3>
                                <ul className="divide-y divide-white/5">
                                    {items.map((item) => (
                                        <Row
                                            key={item.key}
                                            title={item.title}
                                            subtitle={item.subtitle}
                                            href={item.href}
                                            status={item.status}
                                            points={item.points_awarded}
                                            date={formatDate(item.created_at)}
                                        />
                                    ))}
                                </ul>
                            </div>
                        ))}
                </div>
            )}
        </Panel>
    )
}
