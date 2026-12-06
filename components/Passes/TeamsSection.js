import { useState } from 'react'
import { ArrowRight, Check, Flag, KeyRound, Send, Trophy } from 'lucide-react'
import { FORM_TYPE_LABEL } from '../../lib/fest'
import { GlassCard, SectionIntro } from '../Fest/festive'
import { Badge, Button, ButtonLink, cx } from '../Fest/ui'
import InviteLinkForm from './InviteLinkForm'
import TeamRequestModal from './TeamRequestModal'

const TEAM_TYPES = [
    {
        type: 'CONTINGENT',
        icon: Flag,
        title: 'Contingent',
        tagline: 'For a college delegation across many events',
        points: [
            'Your college leader registers every member and manages the team from a private leader portal.',
            'Pick a fest pass and an optional Basic or Pro stay for each member.',
            'Members join any events for free, and the leader forms the teams.',
        ],
        facts: [
            ['Events', 'Any events, free'],
            ['Passes & stays', 'Chosen per member'],
            ['Payment', 'Pay now online, or pay later'],
        ],
        cta: 'Request a contingent link',
    },
    {
        type: 'GROUP',
        icon: Trophy,
        title: 'Group',
        tagline: 'For a squad entering one event',
        points: [
            'Tied to one event, picked when your link is created.',
            'The leader registers the squad and pays for everyone in one checkout.',
            'Each member gets the event entry plus a fest pass.',
        ],
        facts: [
            ['Events', 'One event per link'],
            ['Passes', 'One pass per member'],
            ['Payment', 'Leader pays online, college coupons apply'],
        ],
        cta: 'Request a group link',
    },
]

function TeamTypeCard({ entry, index, onRequest }) {
    const Icon = entry.icon
    return (
        <GlassCard
            as="li"
            className="flex h-full flex-col gap-5 p-6 motion-safe:animate-rise-in motion-safe:transition motion-safe:duration-300 motion-safe:hover:-translate-y-1 hover:border-[rgba(242,226,121,0.5)]"
            style={{ animationDelay: `${index * 100}ms` }}
        >
            <div className="flex items-center gap-3">
                <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(145deg,#F2E279,#d4af4e)] text-[#1c1023]"
                    aria-hidden="true"
                >
                    <Icon size={22} />
                </span>
                <div>
                    <h3 className="font-display text-2xl text-[#f7f0fa]">{entry.title}</h3>
                    <p className="text-sm text-[#e7c165]">{entry.tagline}</p>
                </div>
            </div>
            <ul className="space-y-2.5">
                {entry.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#d8cbe2]">
                        <Check size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                        {point}
                    </li>
                ))}
            </ul>
            <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03] text-sm">
                {entry.facts.map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                        <dt className="text-[#a998b5]">{label}</dt>
                        <dd className="text-right font-semibold text-[#f3ecf7]">{value}</dd>
                    </div>
                ))}
            </dl>
            <Button variant="secondary" className="mt-auto self-start" onClick={() => onRequest(entry.type)}>
                {entry.cta}
                <ArrowRight size={16} aria-hidden="true" />
            </Button>
        </GlassCard>
    )
}

function LeaderPortals({ memberships }) {
    return (
        <GlassCard className="mb-8 border-[rgba(242,226,121,0.45)] p-5 sm:p-6">
            <h3 className="font-display text-2xl text-[#f7f0fa]">Your leader portals</h3>
            <p className="mt-1 text-sm text-[#c3b5cd]">Add members, pick passes and stays, and check out for your team.</p>
            <ul className="mt-4 space-y-3">
                {memberships.map((membership) => (
                    <li
                        key={membership.form_id}
                        className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-[#f3ecf7]">{membership.title || membership.form_id}</p>
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#a998b5]">
                                <Badge tone="gold">{FORM_TYPE_LABEL[membership.form_type] || membership.form_type}</Badge>
                                {membership.target_college}
                            </p>
                        </div>
                        <ButtonLink href={`/portal/${encodeURIComponent(membership.form_id)}`} size="sm" className="shrink-0">
                            Open your portal
                        </ButtonLink>
                    </li>
                ))}
            </ul>
        </GlassCard>
    )
}

function ActionCard({ icon: Icon, title, text, children, className }) {
    return (
        <GlassCard className={cx('flex flex-col gap-4 p-6', className)}>
            <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[rgba(212,175,78,0.14)] text-[#e7c165]" aria-hidden="true">
                    <Icon size={18} />
                </span>
                <div>
                    <h3 className="text-lg font-semibold text-[#f3ecf7]">{title}</h3>
                    <p className="text-sm leading-relaxed text-[#c3b5cd]">{text}</p>
                </div>
            </div>
            {children}
        </GlassCard>
    )
}

export default function TeamsSection({ memberships = [] }) {
    const [requestType, setRequestType] = useState(null)

    return (
        <section id="teams" aria-labelledby="teams-title" className="scroll-mt-28">
            <SectionIntro
                id="teams-title"
                eyebrow="Contingents & groups"
                title="Coming with your college?"
                description="Bring the whole squad. The Anwesha team creates a private registration link for your college, and one leader handles everyone. Every member still gets their own login, pass and emails."
            />

            {memberships.length > 0 && <LeaderPortals memberships={memberships} />}

            <ul className="grid gap-5 md:grid-cols-2">
                {TEAM_TYPES.map((entry, index) => (
                    <TeamTypeCard key={entry.type} entry={entry} index={index} onRequest={setRequestType} />
                ))}
            </ul>
            <p className="mt-4 text-sm text-[#b9a9c6]">
                Pay later is for contingents: passes work at the gate on their valid days, and your college settles the payment with the fest team.
            </p>

            <div className="mt-8 grid gap-5 lg:grid-cols-2">
                <ActionCard
                    icon={KeyRound}
                    title="Have an invite link?"
                    text="Paste the link your college received, or just its form ID, to sign up as the leader or log in."
                >
                    <InviteLinkForm />
                </ActionCard>
                <ActionCard icon={Send} title="No link yet?" text="Tell us about your team and we will email your private registration link.">
                    <Button size="lg" className="mt-auto w-full sm:w-auto sm:self-start" onClick={() => setRequestType('CONTINGENT')}>
                        Request registration for your college
                    </Button>
                </ActionCard>
            </div>

            {requestType && <TeamRequestModal initialType={requestType} onClose={() => setRequestType(null)} />}
        </section>
    )
}
