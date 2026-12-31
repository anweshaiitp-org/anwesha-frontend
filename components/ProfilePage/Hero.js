import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Contact, School, Users } from 'lucide-react'
import { toast } from 'react-toastify'
import { Card, Sky, festStyles } from '../FestPage'
import Bird from '../FestPage/Bird'
import styles from './ProfilePage.module.css'

const LINE = 'M-90 350C30 372 80 268 170 262S300 296 360 196 440 60 640 44'
const LINE_WIDTH = 560
const LINE_HEIGHT = 380

/** The bird flies along the thread, further with every finished step. The part it has flown is drawn solid. */
function Flight({ progress }) {
    const boxRef = useRef(null)
    const flownRef = useRef(null)
    const goal = useRef(progress)
    const at = useRef(0)
    const size = useRef([0, 0, 1])
    const look = useRef([0, 0])
    const turn = useRef([0, 0])
    goal.current = progress

    useEffect(() => {
        const box = boxRef.current
        const hero = box.closest('[data-hero]')
        const measure = () => {
            // Leaving the page removes the line a moment before this stops watching
            const path = flownRef.current
            if (!path) return
            size.current = [
                box.clientWidth,
                box.clientHeight,
                path.getTotalLength(),
            ]
        }
        const onMove = (event) => {
            const { left, top, width, height } = hero.getBoundingClientRect()
            look.current = [
                (event.clientX - left) / width - 0.27,
                (event.clientY - top) / height - 0.6,
            ]
        }
        const watcher = new ResizeObserver(measure)
        measure()
        watcher.observe(box)
        // Only a mouse: following a finger that scrolls would shake the bird
        const mouse = window.matchMedia('(hover: hover)').matches
        if (mouse)
            hero.addEventListener('pointermove', onMove, { passive: true })
        return () => {
            watcher.disconnect()
            hero.removeEventListener('pointermove', onMove)
        }
    }, [])

    const onFrame = useCallback((bird, { gap, time, still }) => {
        const path = flownRef.current
        if (!path) return
        if (size.current[2] === 1)
            size.current = [
                bird.parentNode.clientWidth,
                bird.parentNode.clientHeight,
                path.getTotalLength(),
            ]
        const [width, height, length] = size.current
        at.current = still
            ? goal.current
            : at.current +
              (goal.current - at.current) * (1 - Math.exp(-gap * 1.6))
        const part = 0.3 + at.current * 0.42
        const point = path.getPointAtLength(length * part)
        const x = (point.x / LINE_WIDTH) * width
        const y =
            (point.y / LINE_HEIGHT) * height +
            (still ? 0 : Math.sin(time * 1.3) * 6)
        turn.current = turn.current.map((value, i) =>
            still ? 0 : value + (look.current[i] - value) * 0.06
        )
        const climb = (goal.current - at.current) * -14
        path.setAttribute('stroke-dasharray', `${part} 2`)
        bird.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(
            1
        )}px) scaleX(-1) rotate(${climb.toFixed(1)}deg) rotateY(${(
            turn.current[0] * -26
        ).toFixed(1)}deg) rotateX(${(turn.current[1] * -18).toFixed(1)}deg)`
    }, [])

    return (
        <div className={styles.flight} data-depth="-70" aria-hidden="true">
            <div className={styles.art} ref={boxRef}>
                <svg
                    className={styles.line}
                    viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT}`}
                    preserveAspectRatio="none"
                    fill="none"
                    stroke="#ffe9cf"
                >
                    <path
                        d={LINE}
                        strokeOpacity=".45"
                        strokeWidth="1.5"
                        strokeDasharray="3 8"
                        vectorEffect="non-scaling-stroke"
                    />
                    <path
                        ref={flownRef}
                        d={LINE}
                        pathLength="1"
                        strokeDasharray="0.3 2"
                        strokeWidth="2.5"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
                <Bird
                    className={styles.bird}
                    onFrame={onFrame}
                    redrawKey={progress}
                />
            </div>
        </div>
    )
}

function AnweshaId({ id }) {
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        if (!copied) return undefined
        const timer = setTimeout(() => setCopied(false), 1800)
        return () => clearTimeout(timer)
    }, [copied])

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(id)
            setCopied(true)
        } catch {
            toast.error('Could not copy. Please copy it by hand.')
        }
    }
    const Icon = copied ? Check : Copy
    return (
        <li>
            <Contact size={20} aria-hidden="true" />
            {id}
            <button
                type="button"
                className={styles.copy}
                onClick={copy}
                aria-label="Copy Anwesha ID"
            >
                <Icon size={18} aria-hidden="true" />
            </button>
            <span className={festStyles.unseen} role="status">
                {copied ? 'Copied' : ''}
            </span>
        </li>
    )
}

export function ActionButton({
    action,
    busy,
    onRun,
    className = festStyles.big,
}) {
    if (!action) return null
    if (action.href?.startsWith('/'))
        return (
            <Link className={className} href={action.href}>
                {action.label}
            </Link>
        )
    if (action.href)
        return (
            <a className={className} href={action.href}>
                {action.label}
            </a>
        )
    return (
        <button
            type="button"
            className={className}
            disabled={busy}
            onClick={() => onRun(action)}
        >
            {busy ? 'Opening…' : action.label}
        </button>
    )
}

function NextCard({ view, busy, onRun }) {
    const { pass } = view
    return (
        <Card accent="#ef0f7e">
            <div className={styles.now}>
                <h2>{view.title}</h2>
                <p>{view.text}</p>
                <ActionButton action={view.action} busy={busy} onRun={onRun} />
            </div>
            {pass && (
                <div className={styles.pass} data-none={pass.none || undefined}>
                    <span>
                        <b>{pass.name}</b>
                        {pass.note}
                    </span>
                    <em>{pass.stub}</em>
                </div>
            )}
            {view.warn && <p className={festStyles.warn}>{view.warn}</p>}
            {view.steps.length > 0 && (
                <>
                    <h3>{view.listTitle}</h3>
                    <ol className={styles.todo}>
                        {view.steps.map((step, i) => (
                            <li key={`${i}-${step.name}`} data-look={step.look}>
                                <i aria-hidden="true">
                                    {step.look === 'done' && (
                                        <Check size={17} strokeWidth={3} />
                                    )}
                                </i>
                                <span>{step.name}</span>
                                <small>{step.state}</small>
                            </li>
                        ))}
                    </ol>
                </>
            )}
        </Card>
    )
}

/** A card with one message, while loading or when something could not be loaded. */
export function MessageCard({ title, text, onRetry }) {
    return (
        <Card accent="#ef0f7e" role={onRetry ? 'alert' : 'status'}>
            <div className={styles.now}>
                <h2>{title}</h2>
                <p>{text}</p>
                {onRetry && (
                    <button
                        type="button"
                        className={festStyles.big}
                        onClick={onRetry}
                    >
                        Try again
                    </button>
                )}
            </div>
        </Card>
    )
}

/** Name, bird and the card with the next step. Without `view` it shows `children` in place of that card. */
export default function Hero({ user, college, view, busy, onRun, children }) {
    return (
        <section
            className={styles.top}
            data-hero
            style={{ '--p': view?.progress ?? 0 }}
        >
            <Sky className={styles.sky} sunClass={styles.sun} />
            <div className={`${styles.who} ${festStyles.opens}`}>
                <p className={styles.count}>{view?.countdown || '\u00a0'}</p>
                <h1>{user?.full_name || (user ? 'Your profile' : '\u00a0')}</h1>
                <ul className={festStyles.facts}>
                    {user?.anwesha_id && <AnweshaId id={user.anwesha_id} />}
                    {college && (
                        <li>
                            <School size={20} aria-hidden="true" />
                            {college}
                        </li>
                    )}
                    {view?.kindLabel && (
                        <li>
                            <Users size={20} aria-hidden="true" />
                            {view.kindLabel}
                        </li>
                    )}
                </ul>
                <Flight progress={view?.progress ?? 0} />
            </div>
            <div className={styles.sheet}>
                {view ? (
                    <NextCard view={view} busy={busy} onRun={onRun} />
                ) : (
                    children
                )}
            </div>
        </section>
    )
}
