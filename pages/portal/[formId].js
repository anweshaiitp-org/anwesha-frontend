import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { CreditCard, Lock, Trophy, Users } from 'lucide-react'
import { AuthContext } from '../../components/authContext'
import { api, loginUrl } from '../../lib/api'
import CheckoutTab from '../../components/Portal/CheckoutTab'
import EventsTab from '../../components/Portal/EventsTab'
import MembersTab from '../../components/Portal/MembersTab'
import PortalHeader from '../../components/Portal/PortalHeader'
import { Button, ButtonLink, ErrorBlock, LoadingBlock, Panel, cx } from '../../components/Fest/ui'
import editorialStyles from '../../styles/fest-editorial.module.css'

const TABS = [
    { id: 'members', label: 'Members', Icon: Users },
    { id: 'checkout', label: 'Checkout & payments', Icon: CreditCard },
    { id: 'events', label: 'Events', Icon: Trophy },
]

function NotLeader({ message, formId, onSwitch }) {
    return (
        <Panel className="mx-auto max-w-xl text-center sm:p-10">
            <Lock size={40} className="mx-auto text-[#e7c165]" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-bold">Only the team leader can manage this registration</h1>
            <p className="mt-3 text-sm text-[#c3b5cd]">{message}</p>
            <p className="mt-2 text-sm text-[#c3b5cd]">If you were added as a member, your pass and events are in your profile.</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink href="/profile">Go to my profile</ButtonLink>
                <Button variant="secondary" onClick={onSwitch}>
                    Log in as the leader
                </Button>
            </div>
            <p className="mt-4 text-xs text-[#9c8aa8]">Registration link: /forms/{formId}</p>
        </Panel>
    )
}

function Tabs({ active, onChange, counts }) {
    const refs = useRef({})
    const handleKey = (event, index) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        let next = index
        if (event.key === 'ArrowRight') next = (index + 1) % TABS.length
        if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length
        if (event.key === 'Home') next = 0
        if (event.key === 'End') next = TABS.length - 1
        onChange(TABS[next].id)
        refs.current[TABS[next].id]?.focus()
    }

    return (
        <div role="tablist" aria-label="Leader portal sections" className="flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-[#1c1023] p-1">
            {TABS.map(({ id, label, Icon }, index) => {
                const selected = active === id
                return (
                    <button
                        key={id}
                        ref={(node) => {
                            refs.current[id] = node
                        }}
                        id={`tab-${id}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`panel-${id}`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(id)}
                        onKeyDown={(event) => handleKey(event, index)}
                        className={cx(
                            'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa31a]',
                            selected ? 'bg-[#ffa31a] text-[#14102b] shadow-sm' : 'text-[rgba(20,16,43,0.72)] hover:bg-[#14102b]/5 hover:text-[#14102b]'
                        )}
                    >
                        <Icon size={16} aria-hidden="true" />
                        {label}
                        {counts[id] ? (
                            <span className={cx('rounded-full px-2 text-xs', selected ? 'bg-[#1c1023]/15' : 'bg-white/10')}>{counts[id]}</span>
                        ) : null}
                    </button>
                )
            })}
        </div>
    )
}

export default function LeaderPortalPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const formId = typeof router.query.formId === 'string' ? router.query.formId : ''
    const activeTab = TABS.some((tab) => tab.id === router.query.tab) ? router.query.tab : 'members'
    const initialCoupon = typeof router.query.coupon === 'string' ? router.query.coupon : ''

    const [overview, setOverview] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const routerRef = useRef(router)
    routerRef.current = router

    const load = useCallback(async () => {
        if (!formId) return
        const result = await api.get(`/portal/${encodeURIComponent(formId)}`)
        if (result.ok) {
            setOverview(result.data)
            setError(null)
        } else if (result.status === 401) {
            routerRef.current.replace(loginUrl(routerRef.current.asPath))
            return
        } else {
            setError(result)
        }
        setLoading(false)
    }, [formId])

    const ready = router.isReady && auth.isAuth && !auth.mustChangePassword

    useEffect(() => {
        if (ready) load()
    }, [ready, load])

    const setTab = (tab) => {
        router.replace({ pathname: router.pathname, query: { ...router.query, tab } }, undefined, { shallow: true, scroll: false })
    }

    const switchAccount = () => {
        auth.logout()
        router.push(loginUrl(`/forms/${encodeURIComponent(formId)}`))
    }

    const title = overview?.form?.title ? `${overview.form.title} · Leader portal | Anwesha` : 'Leader portal | Anwesha'
    const members = overview?.members || []
    const counts = {
        members: members.filter((member) => member.status !== 'CANCELLED').length,
        checkout: members.filter((member) => member.status === 'DRAFT').length,
    }

    let content
    if (!ready || loading) {
        content = <LoadingBlock label="Loading your registration…" />
    } else if (error?.code === 'NOT_LEADER') {
        content = <NotLeader message={error.message} formId={formId} onSwitch={switchAccount} />
    } else if (error) {
        content = (
            <ErrorBlock
                title={error.status === 404 ? 'Registration not found' : 'Could not load this registration'}
                message={error.status === 404 ? 'This registration link does not exist or was removed. Check the link you received.' : error.message}
                onRetry={error.status === 404 ? undefined : load}
                action={<ButtonLink href="/profile" variant="ghost">Go to profile</ButtonLink>}
            />
        )
    } else if (overview) {
        const { form, event, catalog, orders } = overview
        content = (
            <div className="space-y-6">
                <PortalHeader form={form} event={event} />
                <Tabs active={activeTab} onChange={setTab} counts={counts} />
                <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`} tabIndex={0} className="focus:outline-none">
                    {activeTab === 'members' && (
                        <MembersTab formId={formId} form={form} catalog={catalog} members={members} profile={auth.state?.user} reload={load} />
                    )}
                    {activeTab === 'checkout' && (
                        <CheckoutTab
                            formId={formId}
                            form={form}
                            members={members}
                            orders={orders || []}
                            initialCoupon={initialCoupon}
                            reload={load}
                            onGoToMembers={() => setTab('members')}
                        />
                    )}
                    {activeTab === 'events' && <EventsTab formId={formId} form={form} members={members} />}
                </div>
            </div>
        )
    }

    return (
        <>
            <Head>
                <title>{title}</title>
                <meta name="robots" content="noindex" />
            </Head>
            <div className={editorialStyles.portalPage}>
                <div className={editorialStyles.portalContainer}>
                    <div className={editorialStyles.portalCard}>
                        <div className={editorialStyles.creamScope}>{content}</div>
                    </div>
                </div>
            </div>
        </>
    )
}
