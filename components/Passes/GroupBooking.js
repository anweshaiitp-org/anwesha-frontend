import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Search, UserPlus, X } from 'lucide-react'
import { api, loginUrl } from '../../lib/api'
import { TEAM_SIZE, festErrorMessage, formatINR } from '../../lib/fest'
import { Spinner, cx } from '../Fest/ui'
import { CheckoutError } from './PassPurchase'
import useStageIn from './useStageIn'
import styles from './Passes.module.css'

const TeamRequestModal = dynamic(() => import('./TeamRequestModal'), { ssr: false })

const MAX_PEOPLE = 10

const REQUEST_STEPS = [
    `Send a request with the number of people, at least ${TEAM_SIZE.GROUP.min}, counting you.`,
    'Our team contacts you about the price and the payment.',
    'You get a private link for your group by email.',
    'Everyone opens the link and fills in their own details, with their Aadhaar card and college ID.',
    'Our team checks the IDs. Then everyone gets their own ticket.',
]

const buildSteps = (withStay) => [
    `Every teammate creates an Anwesha account${withStay ? ' and sets their gender in their profile' : ''}.`,
    'One of you logs in here and searches each teammate by email or Anwesha ID.',
    'Check the name, Anwesha ID and email, then add them. A group is 2 to 10 people, counting you.',
    'You pay for everyone in one payment. The price per person drops as the group grows.',
    'After the payment, everyone uploads their Aadhaar card and college ID from their own account.',
    'Our team checks the IDs. Then everyone gets their own ticket.',
]

/** One row for every price: 1 person, 2 to 3 people, 4 to 10 people. */
const priceRows = (pack) => {
    const max = pack.max_people || MAX_PEOPLE
    const starts = [{ from: 1, price: pack.price }, ...(pack.group_prices || []).map((row) => ({ from: row.min_people, price: row.price }))]
    return starts.map((row, index) => ({ ...row, to: index + 1 < starts.length ? starts[index + 1].from - 1 : max }))
}

const peopleLabel = ({ from, to }) => (from === to ? `${from} ${from === 1 ? 'person' : 'people'}` : `${from} to ${to} people`)

function PriceTable({ rows, count }) {
    return (
        <table className={styles.prices}>
            <caption className="sr-only">Price per person by group size</caption>
            <tbody>
                {rows.map((row) => {
                    const current = count >= row.from && count <= row.to
                    return (
                        <tr key={row.from} className={cx(current && styles.priceNow)} aria-current={current || undefined}>
                            <th scope="row">{peopleLabel(row)}</th>
                            <td>
                                <strong>{formatINR(row.price)}</strong> {row.from > 1 && 'each'}
                            </td>
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

function Person({ person, tag, onRemove, disabled }) {
    return (
        <>
            <div className={styles.who}>
                <strong>{person.full_name}</strong>
                <span>{person.anwesha_id}</span>
                <span>{person.email_id}</span>
            </div>
            {tag && <em>{tag}</em>}
            {onRemove && (
                <button type="button" onClick={onRemove} disabled={disabled} aria-label={`Remove ${person.full_name}`}>
                    <X size={20} aria-hidden="true" />
                </button>
            )}
        </>
    )
}

function TeammateSearch({ taken, full, disabled, onAdd }) {
    const [query, setQuery] = useState('')
    const [searching, setSearching] = useState(false)
    const [found, setFound] = useState(null)
    const [message, setMessage] = useState('')

    const search = async (event) => {
        event.preventDefault()
        const value = query.trim()
        setFound(null)
        if (!value) {
            setMessage('Enter an email address or an Anwesha ID.')
            return
        }
        setMessage('')
        setSearching(true)
        const key = value.includes('@') ? 'email' : 'anwesha_id'
        const result = await api.get(`/fest/group/teammate?${key}=${encodeURIComponent(value)}`)
        setSearching(false)
        if (!result.ok) {
            setMessage(festErrorMessage(result, 'Could not search. Please try again.'))
            return
        }
        const { teammate } = result.data
        if (taken.includes(teammate.anwesha_id)) {
            setMessage(`${teammate.full_name} is already in your group.`)
            return
        }
        setFound(teammate)
    }

    const add = () => {
        onAdd(found)
        setFound(null)
        setQuery('')
        document.getElementById('teammate-search')?.focus()
    }

    if (full) return <p className={styles.groupNote}>Your group is full. A group can have at most {MAX_PEOPLE} people.</p>
    return (
        <>
            <form onSubmit={search} className={styles.search} role="search">
                <label htmlFor="teammate-search">Teammate’s email or Anwesha ID</label>
                <div>
                    <input
                        id="teammate-search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={254}
                        disabled={disabled}
                        aria-describedby="teammate-result"
                    />
                    <button type="submit" disabled={disabled || searching} aria-busy={searching || undefined}>
                        {searching ? <Spinner /> : <Search size={20} aria-hidden="true" />}
                        Search
                    </button>
                </div>
            </form>
            <div id="teammate-result" aria-live="polite">
                {message && <p className={styles.groupNote}>{message}</p>}
                {found && (
                    <div className={styles.found}>
                        <Person person={found} />
                        {found.can_join ? (
                            <button type="button" onClick={add} className={styles.add}>
                                <UserPlus size={20} aria-hidden="true" />
                                Add to group
                            </button>
                        ) : (
                            <p>{found.reason}.</p>
                        )}
                    </div>
                )}
            </div>
        </>
    )
}

function Builder({ checkout, me, pack, teammates, setTeammates }) {
    const reduce = useReducedMotion()
    const { submitting, checkoutGroup } = checkout
    const rows = priceRows(pack)
    const count = teammates.length + 1
    const row = rows.find((entry) => count >= entry.from && count <= entry.to) || rows[rows.length - 1]
    const next = rows.find((entry) => entry.from > count && entry.price < row.price)
    const needed = next ? next.from - count : 0
    const total = count * row.price
    const fullTotal = count * (pack.actual_price || pack.price)

    return (
        <>
            <TeammateSearch
                taken={teammates.map((person) => person.anwesha_id)}
                full={count >= (pack.max_people || MAX_PEOPLE)}
                disabled={submitting}
                onAdd={(person) => setTeammates((current) => [...current, person])}
            />
            <ul className={styles.people} aria-label="People in your group">
                <li>
                    <Person person={me} tag="You" />
                </li>
                <AnimatePresence initial={false}>
                    {teammates.map((person) => (
                        <motion.li
                            key={person.anwesha_id}
                            initial={reduce ? false : { opacity: 0, x: 60 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={reduce ? undefined : { opacity: 0, x: 60 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        >
                            <Person
                                person={person}
                                disabled={submitting}
                                onRemove={() => setTeammates((current) => current.filter((entry) => entry.anwesha_id !== person.anwesha_id))}
                            />
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
            {needed > 0 && (
                <p className={styles.groupNote}>
                    Add {needed} more {needed === 1 ? 'person' : 'people'} and everyone pays {formatINR(next.price)}.
                </p>
            )}
            <div className={styles.total} aria-live="polite">
                <p>
                    {count} × {formatINR(row.price)}
                    {fullTotal > total && (
                        <s>
                            <span className="sr-only">Earlier price </span>
                            {formatINR(fullTotal)}
                        </s>
                    )}
                    <strong>{formatINR(total)}</strong>
                </p>
                <button type="button" className={styles.pay} disabled={count < 2 || submitting} aria-busy={submitting || undefined} onClick={() => checkoutGroup(teammates.map((person) => person.anwesha_id))}>
                    {submitting && <Spinner />}
                    {submitting ? 'Starting…' : count < 2 ? 'Add a teammate first' : `Pay for ${count} people`}
                </button>
            </div>
        </>
    )
}

/**
 * One person adds teammates by email or Anwesha ID and pays for everyone at once. Needs a login.
 * While the team has set no group prices, larger groups send a request here instead.
 */
export default function GroupBooking({ checkout, fest, profile }) {
    const sectionRef = useRef(null)
    const [teammates, setTeammates] = useState([])
    const { isAuth, heldPass, confirmed, packageOpen, pack, groupError } = checkout
    const open = packageOpen && fest.hasGroups
    const byRequest = !fest.loading && !fest.hasGroups
    const [requesting, setRequesting] = useState(false)
    const steps = byRequest ? REQUEST_STEPS : buildSteps(fest.withStay)

    useStageIn(sectionRef, (tl) => {
        tl.from('[data-group-head]', { y: 28, autoAlpha: 0 }, 0)
            .from('[data-group-step]', { x: -40, autoAlpha: 0, stagger: 0.09 }, 0.15)
            .from('[data-group-desk]', { y: 90, rotate: 4, autoAlpha: 0, duration: 0.9 }, 0.2)
    })

    let desk
    if (heldPass || confirmed) desk = <p className={styles.groupNote}>You already have your pass. A teammate without a pass can start a group from their own account.</p>
    else if (!isAuth) {
        desk = (
            <>
                <p className={styles.groupNote}>A group needs an account, so log in first.</p>
                <a href={loginUrl('/anweshapass#group')} className={styles.pay}>
                    Log in to start a group
                </a>
            </>
        )
    } else if (!profile) desk = <Spinner className="h-7 w-7" />
    else desk = <Builder checkout={checkout} me={profile} pack={pack} teammates={teammates} setTeammates={setTeammates} />

    return (
        <section ref={sectionRef} id="group" aria-labelledby="group-title" className={styles.group}>
            <div className={cx(styles.inner, styles.groupGrid)}>
                <div>
                    <div data-group-head>
                        <h2 id="group-title" className={styles.heading}>
                            Bring your friends. Pay less.
                        </h2>
                        <p className={styles.packText}>
                            {byRequest ? `Coming with ${TEAM_SIZE.GROUP.min} or more people? Send us a request.` : 'Book for 2 to 10 people in one payment.'} Everyone gets the{' '}
                            {fest.withStay ? 'full pass, stay and food' : '3-day pass'} on their own account.
                        </p>
                        {byRequest && (
                            <button type="button" className={cx(styles.pay, 'mb-8')} onClick={() => setRequesting(true)}>
                                Request group registration
                            </button>
                        )}
                    </div>
                    <ol className={styles.groupSteps}>
                        {steps.map((step) => (
                            <li key={step} data-group-step>
                                {step}
                            </li>
                        ))}
                    </ol>
                </div>
                {/* Before the sale there is nothing to book, so only the steps show */}
                {open && (
                    <div className={styles.desk} data-group-desk>
                        <h3>Your group</h3>
                        <PriceTable rows={priceRows(pack)} count={teammates.length + 1} />
                        {desk}
                        {groupError && <CheckoutError error={groupError} checkout={checkout} />}
                    </div>
                )}
            </div>
            {requesting && <TeamRequestModal type="GROUP" needsStay={fest.withStay} onClose={() => setRequesting(false)} />}
        </section>
    )
}
