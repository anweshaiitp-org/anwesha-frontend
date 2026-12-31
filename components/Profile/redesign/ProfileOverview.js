import { memo, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
    AlertCircle,
    Bed,
    Camera,
    ChevronDown,
    CheckCircle2,
    Clock,
    CreditCard,
    KeyRound,
    LogOut,
    Pencil,
    ShieldCheck,
    Ticket,
} from 'lucide-react'
import styles from '../../../styles/profile-redesign.module.css'
import { formatDate, genderLabel } from '../../../lib/fest'
import { ButtonLoader } from '../../Loader'
import { createLoop, prefersStill } from './motion'

const MISSING = 'Not added yet'

/** Counts up to the live number once, so the wait for the fest feels like it is moving. */
function CountUp({ value }) {
    const ref = useRef(null)
    useEffect(() => {
        if (prefersStill()) return undefined
        let passed = 0
        const loop = createLoop((seconds) => {
            if (!ref.current) return false
            passed = Math.min(1, passed + seconds / 1.3)
            ref.current.textContent = Math.round(value * (1 - (1 - passed) ** 3))
            return passed < 1
        })
        loop.wake()
        return loop.stop
    }, [value])
    return <b ref={ref}>{value}</b>
}

export const ProfileFacts = memo(function ProfileFacts({
    profile,
    institute,
    locked,
    festDates,
    daysToGo,
    onEdit,
    onChangePassword,
    onChangePhoto,
    onLogout,
}) {
    return (
        <section id="details" className={styles.profile} aria-label="Your details">
            {daysToGo > 0 ? (
                <p className={styles.countdown}>
                    <CountUp value={daysToGo} />
                    <span>
                        {daysToGo === 1 ? 'day to go' : 'days to go'}
                        <small>{festDates}</small>
                    </span>
                </p>
            ) : (
                festDates && (
                    <p className={styles.countdown}>
                        <span>{festDates}</span>
                    </p>
                )
            )}
            <dl className={styles.facts}>
                <div>
                    <dt>College</dt>
                    <dd>{institute || MISSING}</dd>
                </div>
                <div>
                    <dt>Email</dt>
                    <dd>{profile.email_id || MISSING}</dd>
                </div>
                <div>
                    <dt>Phone</dt>
                    <dd>{profile.phone_number || MISSING}</dd>
                </div>
                <div>
                    <dt>Personal</dt>
                    <dd>
                        {[profile.gender && genderLabel(profile.gender), formatDate(profile.dob) || profile.dob]
                            .filter(Boolean)
                            .join(', ') || MISSING}
                    </dd>
                </div>
            </dl>

            <div className={styles.controls} role="group" aria-label="Account">
                <button type="button" className={styles.btn} onClick={onEdit}>
                    <Pencil size={16} aria-hidden="true" />
                    {locked ? 'Why can’t I edit this?' : 'Edit profile'}
                </button>
                {profile.has_password === false ? (
                    <Link className={styles.btn} href="/set-password?callbackUrl=/profile">
                        <KeyRound size={16} aria-hidden="true" />
                        Add password
                    </Link>
                ) : (
                    <button type="button" className={styles.btn} onClick={onChangePassword}>
                        <KeyRound size={16} aria-hidden="true" />
                        Change password
                    </button>
                )}
                <button type="button" className={styles.btn} onClick={onChangePhoto}>
                    <Camera size={16} aria-hidden="true" />
                    Update photo
                </button>
                <button type="button" className={styles.btn} onClick={onLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                </button>
            </div>
        </section>
    )
})

const STATUS_ICONS = { pass: Ticket, payment: CreditCard, documents: ShieldCheck, stay: Bed }
const NOTE_ICONS = { good: CheckCircle2, due: AlertCircle, wait: Clock }

export const StatusOverview = memo(function StatusOverview({ items, onNavigate }) {
    return (
        <ul className={styles.status} aria-label="Your status">
            {items.map((item) => {
                const Icon = STATUS_ICONS[item.id]
                const NoteIcon = NOTE_ICONS[item.tone]
                return (
                    <li key={item.id}>
                        <a
                            href={`#${item.target}`}
                            onClick={(event) => {
                                event.preventDefault()
                                onNavigate(item.target)
                            }}
                        >
                            <span className={styles.statusLabel}>
                                <Icon size={18} aria-hidden="true" />
                                {item.label}
                            </span>
                            {/* Keyed by its text, so a change of status animates in */}
                            <span
                                key={`${item.value}-${item.note}`}
                                className={styles.statusValue}
                                data-tone={item.tone}
                            >
                                <strong>{item.value}</strong>
                                {item.note && (
                                    <span className={styles[item.tone] || ''}>
                                        {NoteIcon && <NoteIcon size={15} aria-hidden="true" />}
                                        {item.note}
                                    </span>
                                )}
                            </span>
                            <i className={styles.statusMeter} style={{ '--level': item.level }} aria-hidden="true" />
                        </a>
                    </li>
                )
            })}
        </ul>
    )
})

// One sheet of paper, folded a little further for every status in place. The last fold is the bird.
export const FOLDS = [
    [
        ['100,12 188,100 100,100', '#ff7a45'],
        ['188,100 100,188 100,100', '#e0431c'],
        ['100,188 12,100 100,100', '#c93512'],
        ['12,100 100,12 100,100', '#f4582b'],
    ],
    [
        ['100,46 190,136 100,136', '#ffdcc0'],
        ['100,46 100,136 10,136', '#fff3e2'],
        ['10,136 190,136 100,150', '#e0431c'],
    ],
    [
        ['100,12 152,82 100,190', '#e0431c'],
        ['100,12 100,190 48,82', '#ff7a45'],
        ['100,12 126,47 100,96 74,47', '#fff3e2'],
    ],
    [
        ['100,70 128,112 100,186', '#c93512'],
        ['100,70 100,186 72,112', '#f4582b'],
        ['100,70 186,22 128,112', '#ff7a45'],
        ['100,70 14,22 72,112', '#ffdcc0'],
    ],
]

function Origami({ folds, total }) {
    return (
        <div className={styles.sun} style={{ '--glow': 0.35 + (0.65 * folds) / total }} aria-hidden="true">
            {folds >= Math.min(total, FOLDS.length) ? (
                <img key={folds} src="/home27/hero/layer-bird.webp" alt="" />
            ) : (
                <svg key={folds} viewBox="0 0 200 200">
                    {FOLDS[folds].map(([points, fill]) => (
                        <polygon key={points} points={points} fill={fill} />
                    ))}
                </svg>
            )}
        </div>
    )
}

function TaskAction({ task, primary }) {
    const className = primary ? styles.btnPrimary : styles.btn
    if (!task.actionLabel) return null
    return task.href ? (
        <Link href={task.href} className={className}>
            {task.actionLabel}
        </Link>
    ) : (
        <button type="button" className={className} onClick={task.onAction} disabled={task.busy}>
            <ButtonLoader loading={Boolean(task.busy)} label="Working">
                {task.actionLabel}
            </ButtonLoader>
        </button>
    )
}

/** Tasks arrive already sorted by urgency: the first gets the main button, the rest follow as a list. */
export function PendingActions({ tasks, ready, total }) {
    const [showAll, setShowAll] = useState(false)
    const [open, setOpen] = useState(false) // Phones show only the first task until asked
    const [first, ...others] = tasks
    const visible = showAll ? others : others.slice(0, 2)
    const pending = !first.tone

    return (
        <section id="pending" className={styles.pending} aria-labelledby="pending-title">
            <div className={styles.pendingMain}>
                <Origami folds={ready} total={total} />
                <div key={first.id} className={styles.pendingText}>
                    <h2
                        id="pending-title"
                        className={`${styles.nextTitle} ${first.tone === 'done' ? styles.good : ''}`}
                    >
                        {first.title}
                    </h2>
                    <p>{first.text}</p>
                </div>
                <TaskAction task={first} primary />
            </div>
            {others.length > 0 && (
                <button
                    type="button"
                    className={styles.moreTasks}
                    aria-expanded={open}
                    onClick={() => setOpen((value) => !value)}
                >
                    {open ? 'Show less' : `${others.length} more to do`}
                    <ChevronDown size={18} aria-hidden="true" />
                </button>
            )}
            {others.length > 0 && (
                <ul
                    className={`${styles.tasks} ${open ? '' : styles.tasksClosed}`}
                    aria-label={pending ? 'Also to do' : undefined}
                >
                    {visible.map((task) => (
                        <li key={task.id}>
                            <span>{task.title}</span>
                            <TaskAction task={task} />
                        </li>
                    ))}
                    {others.length > 2 && (
                        <li>
                            <button
                                type="button"
                                className={styles.btnQuiet}
                                aria-expanded={showAll}
                                onClick={() => setShowAll((value) => !value)}
                            >
                                {showAll ? 'Show fewer' : `Show ${others.length - 2} more`}
                            </button>
                        </li>
                    )}
                </ul>
            )}
        </section>
    )
}
