import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, MapPin, Ticket, Users } from 'lucide-react'
import { AuthContext } from '../../authContext'
import { loginUrl } from '../../../lib/api'
import { isBedGender } from '../../../lib/fest'
import { cleanEmail } from '../../../lib/person'
import { CONTACT_EMAIL, describeDone, describeForm, describeShut, describeSteps } from './content'
import PaperBird from './PaperBird'
import Scene from './Scene'
import { STEP_NAMES, emptyValues, fieldOfError, findProblems, isContingent, problemsIn, progressOf, stepOfField, stepsOf, tidy, withProfile } from './rules'
import { sendForm } from './sendForm'
import { CheckStep, CollegeStep, PassStep, YouStep, stayText } from './steps'
import styles from './RegistrationForm.module.css'

const NAVBAR_HEIGHT = 70
const SKY = { group: ['#0c1a3a', '#3d1a86'], event: ['#1f0b33', '#7a1467'], leader: ['#071f33', '#0b4f78'], member: ['#071f33', '#0b4f78'] }
const ACCENT = { you: '#ffa31a', college: '#ef0f7e', pass: '#0a9aa6', check: '#6a1fb0' }
const TITLES = { you: 'About you', college: 'College and ID', pass: 'Pass and stay', check: 'Check and submit' }

/** The values, mistakes and steps of the form, and sending it. */
function useRegistration({ type, form, info, onType, onShut }) {
    const user = useContext(AuthContext)?.state?.user
    const [values, setValues] = useState(() => emptyValues(form))
    const [errors, setErrors] = useState({})
    const [step, setStep] = useState(0)
    const [progress, setProgress] = useState('')
    const [failure, setFailure] = useState('')
    const [done, setDone] = useState(null)
    // What gets the keyboard focus after the next render: the title of a part, or a field with a mistake
    const focusRef = useRef('')
    // State changes only at the next render. This stops a second press before that, and changes while the form is sent.
    const sendingRef = useRef(false)
    const uploadedRef = useRef(new Map())
    const aliveRef = useRef(true)

    useEffect(() => {
        aliveRef.current = true
        return () => {
            aliveRef.current = false
        }
    }, [])

    const steps = stepsOf(type)
    const asksStay = type === 'group' && Boolean(info?.catalog?.accommodation?.on_sale)
    const problems = useMemo(() => findProblems(values, { type, asksStay }), [values, type, asksStay])

    useEffect(() => {
        if (user && !sendingRef.current) setValues((current) => withProfile(current, user))
    }, [user])

    const change = (name, value, error) => {
        if (sendingRef.current) return
        setValues((current) => ({
            ...current,
            [name]: typeof value === 'string' ? tidy(name, value) : value,
            // A bed needs Male or Female, so a bed that was chosen before does not stay chosen unseen
            ...(name === 'gender' && !isBedGender(value) && current.stay === 'yes' ? { stay: '' } : {}),
        }))
        setErrors((current) => ({ ...current, [name]: error }))
        setFailure('')
    }

    const open = (index) => {
        focusRef.current = 'title'
        setErrors({})
        setFailure('')
        setStep(index)
    }

    const showMistakes = (index, mistakes) => {
        focusRef.current = Object.keys(mistakes)[0]
        setStep(index)
        setErrors(mistakes)
    }

    const send = async () => {
        sendingRef.current = true
        setFailure('')
        const { result, error } = await sendForm(type, form.form_id, values, uploadedRef.current, setProgress)
        sendingRef.current = false
        // The person left this page meanwhile
        if (!aliveRef.current) return
        setProgress('')
        if (result) {
            focusRef.current = 'title'
            setDone(result)
            return
        }
        if (error.code === 'FORM_CLOSED') return onShut('closed')
        if (error.code === 'CAPACITY_REACHED') return onShut('full')
        if (error.code === 'LEADER_EXISTS') {
            onType('member')
            setFailure('This contingent already has a leader. Submit again to join as a member, or log in if you are the leader.')
            return
        }
        const field = fieldOfError(error.code)
        const index = steps.indexOf(stepOfField(field))
        if (index >= 0) showMistakes(index, { [field]: error.message })
        else setFailure(error.message)
    }

    const next = (event) => {
        event.preventDefault()
        if (sendingRef.current) return
        // Before sending, every part is checked once more
        const last = step === steps.length - 1
        for (const index of last ? steps.keys() : [step]) {
            const mistakes = problemsIn(steps[index], problems)
            if (Object.keys(mistakes).length > 0) return showMistakes(index, mistakes)
        }
        if (last) send()
        else open(step + 1)
    }

    const restart = () => {
        focusRef.current = 'title'
        uploadedRef.current.clear()
        setValues(emptyValues(form))
        setErrors({})
        setStep(0)
        setDone(null)
    }

    return { type, asksStay, values, errors, problems, busy: Boolean(progress), progress, failure, done, steps, step, focusRef, change, open, next, restart }
}

function StepBar({ form }) {
    return (
        <>
            <ol className={styles.steps}>
                {form.steps.map((name, index) => {
                    const share = index < form.step ? 1 : index > form.step ? 0 : 0.15 + 0.85 * progressOf(name, form.problems, form)
                    return (
                        <li key={name}>
                            <button
                                type="button"
                                disabled={index > form.step || form.busy}
                                onClick={() => index !== form.step && form.open(index)}
                                aria-current={index === form.step ? 'step' : undefined}
                                aria-label={`${STEP_NAMES[name]}${index < form.step ? ', done' : ''}`}
                            >
                                <span>{STEP_NAMES[name]}</span>
                                <i style={{ '--w': `${share * 100}%`, '--accent': ACCENT[name] }} />
                            </button>
                        </li>
                    )
                })}
            </ol>
            <p className={styles.count}>
                Part {form.step + 1} of {form.steps.length}
            </p>
        </>
    )
}

function LeaderLink({ type, href }) {
    return (
        <p className={styles.aside}>
            {type === 'leader' ? 'Already registered as the leader?' : 'Are you the leader?'} <Link href={href}>Log in here</Link>
        </p>
    )
}

function FormCard({ registration: form, details, info, leaderHref }) {
    const texts = describeSteps(form.type, details)
    const step = form.steps[form.step]
    const leads = { you: texts.you, college: 'We check these before the fest. Only the Anwesha team can see them.', pass: texts.pass, check: texts.check }
    return (
        <form onSubmit={form.next} noValidate>
            <StepBar form={form} />
            <div className={styles.leaf} key={step}>
                <h2 tabIndex={-1} data-title>
                    {TITLES[step]}
                </h2>
                <p className={styles.lead}>{leads[step]}</p>
                {step === 'you' && <YouStep form={form} texts={texts} />}
                {step === 'college' && <CollegeStep form={form} collegeFromLink={Boolean(details.target_college)} />}
                {step === 'pass' && <PassStep form={form} texts={texts} catalog={info?.catalog} />}
                {step === 'check' && <CheckStep form={form} steps={form.steps} onChange={form.open} />}
            </div>
            {form.failure && (
                <p role="alert" className={styles.failure}>
                    {form.failure}
                </p>
            )}
            <div className={styles.actions}>
                {form.step > 0 && !form.busy && (
                    <button type="button" className={styles.link} onClick={() => form.open(form.step - 1)}>
                        Back
                    </button>
                )}
                <button type="submit" className={styles.big} disabled={form.busy}>
                    {form.busy ? `${form.progress}…` : step === 'check' ? texts.submit : 'Continue'}
                </button>
            </div>
            <p role="status" className={styles.unseen}>
                {form.progress}
            </p>
            {isContingent(form.type) && <LeaderLink type={form.type} href={leaderHref} />}
        </form>
    )
}

const DONE_LINKS = { member: '/events', group: loginUrl('/profile'), event: loginUrl('/profile') }

function DoneCard({ registration: form, details, perchRef, leaderHref }) {
    const { type, values, done } = form
    const texts = describeDone(type, { form: details, email: cleanEmail(values.email_id), result: done })
    const receipt = [
        ['Name', values.full_name],
        ...(type === 'event'
            ? [
                  ['Event', done.data?.event_name],
                  ['Anwesha ID', done.data?.anwesha_id],
                  ['Registration ID', done.data?.registration_id],
              ]
            : [
                  ['College', values.college_name],
                  ['Pass', '3-day pass'],
                  ['Stay', stayText(type, values)],
              ]),
    ].filter(([, value]) => value)
    return (
        <div className={styles.leaf}>
            <Confetti />
            <div ref={perchRef} className={styles.perch} aria-hidden="true" />
            <h2 tabIndex={-1} data-title className={styles.bigTitle}>
                {texts.title}
            </h2>
            <p className={styles.lead}>{texts.text}</p>
            <dl className={`${styles.summary} ${styles.receipt}`}>
                {receipt.map(([name, value]) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <h3>What happens next</h3>
            <ol className={styles.next}>
                {texts.next.map((line) => (
                    <li key={line}>{line}</li>
                ))}
            </ol>
            <div className={styles.actions}>
                <Link className={styles.big} href={type === 'leader' ? leaderHref : DONE_LINKS[type]}>
                    {texts.action}
                </Link>
            </div>
            {type !== 'leader' && (
                <button type="button" className={`${styles.link} ${styles.another}`} onClick={form.restart}>
                    Fill in this form for someone else
                </button>
            )}
        </div>
    )
}

// Pieces of paper that fall once when the form is done: place, delay, colour
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
    left: `${4 + ((i * 37) % 92)}%`,
    animationDelay: `${1.1 + ((i * 7) % 10) / 10}s`,
    background: Object.values(ACCENT)[i % 4],
    '--drift': `${((i * 53) % 120) - 60}px`,
    '--spin': `${240 + ((i * 97) % 480)}deg`,
}))

const Confetti = () => (
    <div className={styles.confetti} aria-hidden="true">
        {CONFETTI.map((style, i) => (
            <i key={i} style={style} />
        ))}
    </div>
)

function ShutCard({ status, type, form, leaderHref, onRetry }) {
    const { title, text } = describeShut(status, type, form)
    return (
        <div className={`${styles.leaf} ${styles.shut}`}>
            <h2 className={styles.bigTitle}>{title}</h2>
            <p className={styles.lead}>{text}</p>
            <div className={styles.actions}>
                {status === 'failed' ? (
                    <button type="button" className={styles.big} onClick={onRetry}>
                        Try again
                    </button>
                ) : (
                    <a className={styles.big} href={`mailto:${CONTACT_EMAIL}`}>
                        Write to us
                    </a>
                )}
            </div>
            <p className={styles.aside}>
                Or call <a href="tel:+918789445978">+91 87894 45978</a>
            </p>
            {isContingent(type) && <LeaderLink type={type} href={leaderHref} />}
        </div>
    )
}

/** The poster on the left with the paper bird, and a card on the right. */
function Layout({ type, intro, pose, landing, accent, perchRef, children }) {
    const lookRef = useRef([0, 0])
    const [dusk, dawn] = SKY[type] || SKY.group
    const follow = (event) => {
        const box = event.currentTarget.getBoundingClientRect()
        lookRef.current = [(event.clientX - box.left) / box.width - 0.27, (event.clientY - box.top) / box.height - 0.6]
    }
    const facts = [
        [CalendarDays, intro.when],
        [MapPin, intro.where],
        [Ticket, intro.event],
        [Users, intro.seats],
    ].filter(([, text]) => text)
    return (
        <div className={styles.page}>
            <div className={styles.wrap} onMouseMove={follow} style={{ '--p': (pose / 4).toFixed(3), '--dusk': dusk, '--dawn': dawn, '--accent': accent }}>
                <Scene type={type} />
                <section className={styles.intro}>
                    <p className={styles.kind}>{intro.kind}</p>
                    <h1>{intro.title}</h1>
                    <ul className={styles.facts}>
                        {facts.map(([Icon, text]) => (
                            <li key={text}>
                                <Icon size={20} aria-hidden="true" />
                                {text}
                            </li>
                        ))}
                    </ul>
                    {intro.description && <p className={styles.about}>{intro.description}</p>}
                    {intro.text && <p className={styles.about}>{intro.text}</p>}
                    <PaperBird pose={pose} landing={landing} perchRef={perchRef} lookRef={lookRef} />
                </section>
                <section className={styles.sheet}>
                    <div className={styles.card}>
                        <div className={styles.paper} />
                        <div className={styles.flap} />
                        {children}
                    </div>
                </section>
            </div>
        </div>
    )
}

function OpenForm({ type, form, info, leaderHref, onType, onShut }) {
    const registration = useRegistration({ type, form, info, onType, onShut })
    const perchRef = useRef(null)
    const { steps, step, done, problems, focusRef } = registration
    const current = steps[step]

    useEffect(() => {
        const wanted = focusRef.current
        if (!wanted) return
        focusRef.current = ''
        const card = document.querySelector(`.${styles.sheet}`)
        card.querySelector(wanted === 'title' ? '[data-title]' : `[name="${wanted}"]`)?.focus({ preventScroll: wanted === 'title' })
        const top = card.getBoundingClientRect().top - NAVBAR_HEIGHT
        if (wanted === 'title' && top < 0) window.scrollTo({ top: window.scrollY + top - 12, behavior: 'instant' })
    })

    // Every filled field lifts the paper a little, every finished part folds it
    const share = current === 'check' ? 0.75 : progressOf(current, problems, registration) * 0.35
    const pose = done ? 4 : ((step + share) * 4) / steps.length
    return (
        <Layout type={type} intro={{ ...describeForm(type, form, info), ...(done ? { seats: '', text: '' } : {}) }} pose={pose} landing={Boolean(done)} accent={done ? ACCENT.college : ACCENT[current]} perchRef={perchRef}>
            {done ? (
                <DoneCard registration={registration} details={form} perchRef={perchRef} leaderHref={leaderHref} />
            ) : (
                <FormCard registration={registration} details={form} info={info} leaderHref={leaderHref} />
            )}
        </Layout>
    )
}

const NO_FORM = { kind: 'Registration', title: 'Anwesha 2027', where: 'IIT Patna' }

/**
 * The page behind a /forms/FORM-… link.
 * `status` is loading, open, closed, full, missing or failed. `type` is event, group, leader or member.
 */
export default function RegistrationForm({ status, type, form, info, leaderHref, onType, onShut, onRetry }) {
    const perchRef = useRef(null)
    if (status === 'open') {
        return <OpenForm type={type} form={form} info={info} leaderHref={leaderHref} onType={onType} onShut={onShut} />
    }
    const intro = form ? { ...describeForm(type, form, info), text: '', seats: '' } : NO_FORM
    return (
        <Layout type={type} intro={intro} pose={0} landing={false} accent={ACCENT.college} perchRef={perchRef}>
            {status === 'loading' ? (
                <div className={`${styles.leaf} ${styles.shut}`} role="status">
                    <h2 className={styles.bigTitle}>Opening your form…</h2>
                </div>
            ) : (
                <ShutCard status={status} type={type} form={form} leaderHref={leaderHref} onRetry={onRetry} />
            )}
        </Layout>
    )
}
