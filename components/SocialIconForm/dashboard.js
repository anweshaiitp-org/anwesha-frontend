import React, { useCallback, useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Select from '../ui/select'
import styles from './style.module.css'
import GreetingLottie from '../displaylottie'
import { ButtonLoader } from '../Loader'
import { AuthContext } from '../authContext'
import { hasValidStoredToken, loginUrl } from '../../lib/api'
import { referralShareUrl } from '../../lib/referral'
import {
    OFFLINE_TYPES,
    PLATFORMS,
    SPONSOR_STATUS_LABELS,
    fetchSiDashboard,
    fetchSiProfile,
    fetchSiRewards,
    fetchSiSubmissions,
    formatDate,
    labelFor,
    submitOfflineProof,
    submitSocialProof,
    submitSponsorLead,
} from '../../lib/socialIcon'

const BREAKDOWN = [
    ['referrals', 'Referrals'],
    ['events', 'Event registrations'],
    ['paid', 'Paid registrations'],
    ['social', 'Social media'],
    ['offline', 'Offline publicity'],
    ['sponsorship', 'Sponsorship'],
    ['milestones', 'Milestones'],
]

const isUrl = (value) => {
    try {
        const url = new URL(value.trim())
        return url.protocol === 'https:' || url.protocol === 'http:'
    } catch {
        return false
    }
}

const statusLabel = (s) => SPONSOR_STATUS_LABELS[s] || (s ? s.charAt(0) + s.slice(1).toLowerCase() : '')

function Heading({ children }) {
    return (
        <motion.h1
            className={styles.mainHeading}
            initial={{ opacity: 0, y: '-100%' }}
            whileInView={{ opacity: 1, y: '0%' }}
            transition={{ duration: 1 }}
        >
            {children}
        </motion.h1>
    )
}

// Sign-in / status screens reuse the lottie + card layout of the register page.
function Notice({ title, body, actions }) {
    return (
        <div className={styles.form}>
            <motion.div
                className={styles.lottie_container}
                initial={{ opacity: 0, x: '-100%' }}
                whileInView={{ opacity: 1, x: '0%' }}
                transition={{ duration: 1 }}
            >
                <GreetingLottie animationPath="https://assets4.lottiefiles.com/packages/lf20_dn6rwtwl.json" />
            </motion.div>
            <motion.div
                className={styles.mainForm}
                initial={{ opacity: 0, x: '100%' }}
                whileInView={{ opacity: 1, x: '0%' }}
                transition={{ duration: 1 }}
            >
                <div className={styles.notice}>
                    <h2>{title}</h2>
                    <p>{body}</p>
                    {actions && <div className={styles.noticeActions}>{actions}</div>}
                </div>
            </motion.div>
        </div>
    )
}

function SubmitWork({ onSubmitted }) {
    const [kind, setKind] = useState('social')
    const [form, setForm] = useState({})
    const [submitting, setSubmitting] = useState(false)
    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

    const submit = async (event) => {
        event.preventDefault()
        if (submitting) return
        // Validate, then build the request; nothing is sent until every check passes.
        let send
        if (kind === 'social') {
            if (!isUrl(form.proof_url || '')) return toast.error('Paste the full link to your post (https://…)')
            send = () => submitSocialProof({ platform: form.platform || PLATFORMS[0].value, proof_url: form.proof_url.trim() })
        } else if (kind === 'offline') {
            if (!isUrl(form.proof_url || '')) return toast.error('Paste a link to the photos (Google Drive, Photos, etc.)')
            send = () => submitOfflineProof({ activity_type: form.activity_type || OFFLINE_TYPES[0].value, proof_url: form.proof_url.trim() })
        } else {
            const { sponsor_name = '', contact_person = '', contact_email = '', contact_phone = '' } = form
            if (!sponsor_name.trim() || !contact_person.trim()) return toast.error('Enter the company and the contact person')
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact_email.trim())) return toast.error('Enter a valid contact email')
            if (!/^\+?[0-9][0-9\s-]{6,18}$/.test(contact_phone.trim())) return toast.error('Enter a valid contact phone number')
            send = () =>
                submitSponsorLead({
                    sponsor_name: sponsor_name.trim(),
                    contact_person: contact_person.trim(),
                    contact_email: contact_email.trim(),
                    contact_phone: contact_phone.trim(),
                })
        }
        setSubmitting(true)
        const res = await send()
        setSubmitting(false)
        if (res.ok) {
            toast.success(res.data?.message || 'Submitted. We will review it soon.')
            setForm({})
            onSubmitted()
        } else {
            toast.error(res.message || 'Could not submit')
        }
    }

    const field = (key, label, props = {}) => (
        <div className={styles.field}>
            <label htmlFor={`si_${key}`}>{label}</label>
            <br />
            <input id={`si_${key}`} value={form[key] || ''} onChange={set(key)} {...props} />
        </div>
    )

    return (
        <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Submit your work</h2>
            <p className={styles.panelHint}>Send proof of what you did. Our team reviews it and awards points.</p>
            <div className={styles.tabs} role="tablist" aria-label="Submission type">
                {[
                    ['social', 'Social media post'],
                    ['offline', 'Offline publicity'],
                    ['sponsor', 'Sponsor lead'],
                ].map(([id, label]) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={kind === id}
                        className={kind === id ? styles.tabActive : styles.tab}
                        onClick={() => {
                            setKind(id)
                            setForm({})
                        }}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <form onSubmit={submit} noValidate className={styles.workForm}>
                {kind === 'social' && (
                    <>
                        <div className={styles.field}>
                            <label htmlFor="si_platform">Platform</label>
                            <br />
                            <Select id="si_platform" value={form.platform || PLATFORMS[0].value} onChange={set('platform')}>
                                {PLATFORMS.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        {field('proof_url', 'Link to the post', { type: 'url', placeholder: 'https://www.instagram.com/reel/…' })}
                    </>
                )}
                {kind === 'offline' && (
                    <>
                        <div className={styles.field}>
                            <label htmlFor="si_activity">What did you do?</label>
                            <br />
                            <Select id="si_activity" value={form.activity_type || OFFLINE_TYPES[0].value} onChange={set('activity_type')}>
                                {OFFLINE_TYPES.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        {field('proof_url', 'Link to photos', { type: 'url', placeholder: 'https://drive.google.com/…' })}
                    </>
                )}
                {kind === 'sponsor' && (
                    <>
                        {field('sponsor_name', 'Company / brand', { maxLength: 120 })}
                        {field('contact_person', 'Contact person', { maxLength: 120 })}
                        {field('contact_email', 'Contact email', { type: 'email' })}
                        {field('contact_phone', 'Contact phone', { type: 'tel', inputMode: 'tel' })}
                    </>
                )}
                <div className={styles.buttonWrapper}>
                    <button type="submit" disabled={submitting}>
                        <ButtonLoader loading={submitting} label="Submitting">
                            Submit
                        </ButtonLoader>
                    </button>
                </div>
            </form>
        </section>
    )
}

function Submissions({ submissions }) {
    const { social = [], offline = [], sponsor = [] } = submissions || {}
    const rows = [
        ...social.map((s) => ({ key: s.submission_id, type: 'Social', title: labelFor(PLATFORMS, s.platform), href: s.proof_url, ...s })),
        ...offline.map((s) => ({ key: s.submission_id, type: 'Offline', title: labelFor(OFFLINE_TYPES, s.activity_type), href: s.proof_url, ...s })),
        ...sponsor.map((s) => ({ key: s.lead_id, type: 'Sponsor', title: s.sponsor_name, ...s })),
    ].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))

    return (
        <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Your submissions</h2>
            {rows.length === 0 ? (
                <p className={styles.panelHint}>Nothing yet. Post about Anwesha, put up posters or bring in a sponsor, then submit it above.</p>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Type</th>
                                <th>Details</th>
                                <th>Status</th>
                                <th>Points</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.key}>
                                    <td>{formatDate(r.created_at)}</td>
                                    <td>{r.type}</td>
                                    <td>
                                        {r.href ? (
                                            <a href={r.href} target="_blank" rel="noopener noreferrer">
                                                {r.title}
                                            </a>
                                        ) : (
                                            r.title
                                        )}
                                    </td>
                                    <td>{statusLabel(r.status)}</td>
                                    <td>{r.points_awarded || 0}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}

export default function SocialIconDashboard() {
    const auth = useContext(AuthContext)
    const [mounted, setMounted] = useState(false)
    const [ca, setCa] = useState({ status: 'loading' })
    const [tick, setTick] = useState(0)

    useEffect(() => setMounted(true), [])
    const signedIn = mounted && (Boolean(auth?.token) || hasValidStoredToken())
    const user = auth?.state?.user || null

    useEffect(() => {
        if (!signedIn) return undefined
        let active = true
        ;(async () => {
            const profileRes = await fetchSiProfile()
            if (!active) return
            if (profileRes.status === 404) return setCa({ status: 'none' })
            if (!profileRes.ok) return setCa({ status: 'error', error: profileRes.message })
            const profile = profileRes.data.data
            if (profile.status !== 'APPROVED') return setCa({ status: 'ready', profile })
            const [d, r, s] = await Promise.all([fetchSiDashboard(), fetchSiRewards(), fetchSiSubmissions()])
            if (!active) return
            setCa({
                status: 'ready',
                profile,
                dashboard: d.ok ? d.data.data : null,
                rewards: r.ok ? r.data : null,
                submissions: s.ok ? s.data.data : null,
            })
        })()
        return () => {
            active = false
        }
    }, [signedIn, tick])

    const reload = useCallback(() => setTick((t) => t + 1), [])

    const copy = async (text) => {
        try {
            await navigator.clipboard.writeText(text)
            toast.success('Copied')
        } catch {
            toast.error('Could not copy. Select and copy it manually.')
        }
    }

    const body = () => {
        if (!mounted || (signedIn && ca.status === 'loading')) {
            return <Notice title="Loading…" body="Fetching your Social Icon dashboard." />
        }
        if (!signedIn) {
            return (
                <Notice
                    title="Log in with your Anwesha account"
                    body="Social Icons sign in with the same account they use for Anwesha."
                    actions={
                        <>
                            <Link href={loginUrl('/social-icon/dashboard')} className={styles.linkButton}>
                                Log in
                            </Link>
                            <Link href="/userRegister" className={styles.linkButtonAlt}>
                                Create account
                            </Link>
                        </>
                    }
                />
            )
        }
        if (ca.status === 'error') return <Notice title="Something went wrong" body={ca.error || 'Please refresh the page.'} />
        if (ca.status === 'none') {
            return (
                <Notice
                    title="You have not applied yet"
                    body="Apply to become a Social Icon for your college."
                    actions={
                        <Link href="/social-icon/register" className={styles.linkButton}>
                            Apply now
                        </Link>
                    }
                />
            )
        }
        const { profile } = ca
        if (profile.status === 'PENDING') {
            return (
                <Notice
                    title="Application under review"
                    body={`You applied on ${formatDate(profile.created_at)} from ${profile.college_name}. Your referral code will appear here once approved.`}
                />
            )
        }
        if (profile.status === 'REJECTED') {
            return (
                <Notice
                    title="Application not approved"
                    body="You can update your details and apply again."
                    actions={
                        <Link href="/social-icon/register" className={styles.linkButton}>
                            Apply again
                        </Link>
                    }
                />
            )
        }

        const dash = ca.dashboard || {}
        const breakdown = dash.points_breakdown || {}
        const code = profile.referral_code
        const shareUrl = referralShareUrl(code)
        const shareText = `Join me at Anwesha 2027, IIT Patna! Sign up with my referral code ${code}: ${shareUrl}`
        const rewards = ca.rewards

        return (
            <div className={styles.dashboard}>
                <p className={styles.greeting}>
                    Hi {user?.full_name?.split(' ')[0] || 'there'} · {profile.college_name}, {profile.state}
                </p>

                <section className={`${styles.panel} ${styles.codePanel}`}>
                    <div>
                        <p className={styles.panelHint}>Your referral code</p>
                        <p className={styles.code}>{code}</p>
                        <p className={styles.panelHint}>Points are added when people sign up and register with this code.</p>
                    </div>
                    <div className={styles.noticeActions}>
                        <button type="button" className={styles.linkButton} onClick={() => copy(code)}>
                            Copy code
                        </button>
                        <button type="button" className={styles.linkButtonAlt} onClick={() => copy(shareUrl)}>
                            Copy link
                        </button>
                        <a
                            className={styles.linkButtonAlt}
                            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Share on WhatsApp
                        </a>
                    </div>
                </section>

                <div className={styles.stats}>
                    {[
                        ['Total points', dash.total_points ?? profile.total_points ?? 0],
                        ['Leaderboard rank', dash.leaderboard_position ? `#${dash.leaderboard_position}` : '—'],
                        ['Referrals', dash.referrals_count ?? 0],
                        ['Event registrations', dash.event_registrations_count ?? 0],
                    ].map(([label, value]) => (
                        <div key={label} className={styles.stat}>
                            <p>{label}</p>
                            <strong>{value}</strong>
                        </div>
                    ))}
                </div>

                <section className={styles.panel}>
                    <h2 className={styles.panelTitle}>Where your points came from</h2>
                    <ul className={styles.breakdown}>
                        {BREAKDOWN.map(([key, label]) => (
                            <li key={key}>
                                <span>{label}</span>
                                <strong>{breakdown[key] || 0} xp</strong>
                            </li>
                        ))}
                    </ul>
                </section>

                {rewards?.tiers?.length > 0 && (
                    <section className={styles.panel}>
                        <h2 className={styles.panelTitle}>Rewards</h2>
                        <p className={styles.panelHint}>
                            {rewards.next_tier
                                ? `${rewards.next_tier.points_needed} more points to unlock ${rewards.next_tier.tier.toLowerCase()}.`
                                : 'You have unlocked every tier!'}
                        </p>
                        <ul className={styles.tiers}>
                            {rewards.tiers.map((t) => (
                                <li key={t.tier} className={t.unlocked ? styles.tierUnlocked : undefined}>
                                    <strong>
                                        {t.tier.charAt(0) + t.tier.slice(1).toLowerCase()} · {t.threshold} xp
                                    </strong>
                                    <span>{(t.perks || []).join(', ')}</span>
                                    <span className={styles.tierState}>{t.unlocked ? 'Unlocked' : `${t.points_needed} to go`}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <SubmitWork onSubmitted={reload} />
                <Submissions submissions={ca.submissions} />

                <p className={styles.panelHint} style={{ textAlign: 'center' }}>
                    <Link href="/social-icon/leaderboard">See the full leaderboard</Link> · <Link href="/social-icon">Program details</Link>
                </p>
            </div>
        )
    }

    return (
        <div>
            <ToastContainer position="top-right" autoClose={3000} newestOnTop pauseOnFocusLoss theme="light" />
            <Heading>Social Icon</Heading>
            {body()}
        </div>
    )
}
