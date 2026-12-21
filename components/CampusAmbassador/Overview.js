import { useState } from 'react'
import { referralShareUrl } from '../../lib/referral'
import { Badge, Button, Panel, SectionHeading, cx } from '../Fest/ui'

const BREAKDOWN = [
    ['referrals', 'Referrals'],
    ['events', 'Event registrations'],
    ['paid', 'Paid registrations'],
    ['social', 'Social media'],
    ['offline', 'Offline publicity'],
    ['sponsorship', 'Sponsorship'],
    ['milestones', 'Milestones'],
]

const TIER_STYLES = {
    BRONZE: 'from-[#8c5a2b] to-[#c98b4a]',
    SILVER: 'from-[#8e9aa6] to-[#d5dde5]',
    GOLD: 'from-[#b8862f] to-[#f1cf6b]',
    PLATINUM: 'from-[#6f7fa8] to-[#c5d2f5]',
}

function Stat({ label, value, hint }) {
    return (
        <div className="rounded-xl border border-[rgba(212,175,78,0.18)] bg-[#241530] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9c8aa8]">{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#f3ecf7]">{value}</p>
            {hint && <p className="mt-0.5 text-xs text-[#9c8aa8]">{hint}</p>}
        </div>
    )
}

function CopyButton({ text, label }) {
    const [copied, setCopied] = useState(false)
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            setCopied(false)
        }
    }
    return (
        <Button variant="secondary" size="sm" onClick={copy} aria-live="polite">
            {copied ? 'Copied' : label}
        </Button>
    )
}

export default function Overview({ profile, dashboard, rewards }) {
    const code = profile.referral_code
    const shareUrl = code ? referralShareUrl(code) : ''
    const breakdown = dashboard?.points_breakdown || {}
    const maxPart = Math.max(1, ...BREAKDOWN.map(([key]) => breakdown[key] || 0))
    const shareText = `Join me at Anwesha 2027, IIT Patna! Sign up with my referral code ${code}: ${shareUrl}`

    return (
        <div className="space-y-6">
            <Panel className="bg-gradient-to-br from-[#2a1636] to-[#1c1023]">
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">Your referral code</p>
                        <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-[#e7c165]">{code || '—'}</p>
                        <p className="mt-2 max-w-md text-sm text-[#c3b5cd]">
                            Share it. Every sign-up, event registration and payment from people who use it earns you points.
                        </p>
                    </div>
                    {code && (
                        <div className="flex flex-wrap gap-2">
                            <CopyButton text={code} label="Copy code" />
                            <CopyButton text={shareUrl} label="Copy sign-up link" />
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center rounded-xl border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10"
                            >
                                Share on WhatsApp
                            </a>
                        </div>
                    )}
                </div>
            </Panel>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Total points" value={(dashboard?.total_points ?? profile.total_points ?? 0).toLocaleString('en-IN')} />
                <Stat label="Leaderboard rank" value={dashboard?.leaderboard_position ? `#${dashboard.leaderboard_position}` : '—'} />
                <Stat label="Referred sign-ups" value={dashboard?.referrals_count ?? 0} />
                <Stat
                    label="Registrations"
                    value={dashboard?.event_registrations_count ?? 0}
                    hint={`${dashboard?.paid_registrations_count ?? 0} paid`}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Panel>
                    <SectionHeading title="Points breakdown" />
                    <ul className="space-y-3">
                        {BREAKDOWN.map(([key, label]) => (
                            <li key={key}>
                                <div className="mb-1 flex justify-between text-sm">
                                    <span className="text-[#c3b5cd]">{label}</span>
                                    <span className="font-semibold tabular-nums">{breakdown[key] || 0}</span>
                                </div>
                                <div className="h-2 rounded-full bg-white/5">
                                    <div className="h-2 rounded-full bg-[#e7c165]" style={{ width: `${((breakdown[key] || 0) / maxPart) * 100}%` }} />
                                </div>
                            </li>
                        ))}
                    </ul>
                    {dashboard?.milestones_achieved?.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2">
                            {dashboard.milestones_achieved.map((m) => (
                                <Badge key={m} tone="gold">
                                    {m}
                                </Badge>
                            ))}
                        </div>
                    )}
                </Panel>

                <Panel>
                    <SectionHeading
                        title="Rewards"
                        description={
                            rewards?.next_tier
                                ? `${rewards.next_tier.points_needed} more points to unlock ${rewards.next_tier.tier.toLowerCase()}.`
                                : rewards
                                ? 'You have unlocked every tier. Legend.'
                                : undefined
                        }
                    />
                    <ul className="space-y-3">
                        {(rewards?.tiers || []).map((tier) => {
                            const progress = Math.min(100, ((rewards.current_points || 0) / tier.threshold) * 100)
                            return (
                                <li
                                    key={tier.tier}
                                    className={cx(
                                        'rounded-xl border p-4',
                                        tier.unlocked ? 'border-[rgba(212,175,78,0.45)] bg-[rgba(212,175,78,0.06)]' : 'border-white/10'
                                    )}
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <span className={cx('h-8 w-8 rounded-full bg-gradient-to-br', TIER_STYLES[tier.tier])} aria-hidden="true" />
                                            <div>
                                                <p className="font-semibold capitalize">{tier.tier.toLowerCase()}</p>
                                                <p className="text-xs text-[#9c8aa8]">{tier.threshold.toLocaleString('en-IN')} points</p>
                                            </div>
                                        </div>
                                        {tier.unlocked ? <Badge tone="success">Unlocked</Badge> : <Badge tone="muted">{tier.points_needed} to go</Badge>}
                                    </div>
                                    <p className="mt-2 text-xs text-[#c3b5cd]">{tier.perks.join(' · ')}</p>
                                    {!tier.unlocked && (
                                        <div className="mt-2 h-1.5 rounded-full bg-white/5">
                                            <div className="h-1.5 rounded-full bg-[#e7c165]/70" style={{ width: `${progress}%` }} />
                                        </div>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                </Panel>
            </div>
        </div>
    )
}
