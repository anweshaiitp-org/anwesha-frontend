import { useEffect, useMemo, useRef } from 'react'
import { JetBrains_Mono } from 'next/font/google'
import { STRIPS, lookOf } from './looks'
import { hash, noise } from './noise'
import { peopleFrom } from './people'
import { startShow } from './show'
import styles from './Developers.module.css'

const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500', '700'] })

const COUNTS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' }
const STARS = 11
const STAR =
    'M-10-48H10L7-17 33-33 43-16 16-0 43 16 33 33 7 17 10 48H-10L-7 17-33 33-43 16-16 0-43-16-33-33-7-17Z'

/** Text that show.js types out, and the place after it where the cursor rests. */
function Typed({ text }) {
    return (
        <>
            <span className={styles.srOnly}>{text}</span>
            <span aria-hidden="true">
                {[...text].map((letter, i) => (
                    <span key={i} data-key="letter">
                        {letter}
                    </span>
                ))}
                <span data-key="end">&nbsp;</span>
            </span>
        </>
    )
}

// Each letter on its own piece of paper
const TITLE = [
    ['S', 'navy'],
    ['U', 'white'],
    ['B', 'navy'],
    ['C', 'gold'],
    ['O', 'white'],
    ['O', 'navy'],
    ['R', 'white'],
    ['D', 'navyGold'],
    ['S', 'white'],
]

// Printed on the paper behind the subcoords
const CODE = `const team = await getTeam('web and app development')
const coords = team.filter((person) => person.role === 'coord')
const subcoords = team.filter((person) => person.role === 'subcoord')

export default function Developers({ coords, subcoords }) {
  return (
    <Page>
      <Particles people={coords} />
      <Collage people={subcoords} />
    </Page>
  )
}

// cut every portrait into strips, then weave them back
const strips = (photo, count = 14) =>
  Array.from({ length: count }, (_, i) => ({
    left: (i / count) * photo.width,
    from: i % 2 ? 'above' : 'below',
  }))

timeline
  .from(strips, { yPercent: weave, stagger: 0.02 })
  .to(camera, { ...lookAt(person), ease: 'power3.inOut' })
  .to(strips, { yPercent: 0 })

if (pointer.near(asterisk)) asterisk.push(pointer.velocity)
window.addEventListener('resize', layout)

`.repeat(3)

/** The torn upper edge of a sheet of paper, 1000 wide. */
function tornEdge(seed, depth) {
    let path = 'M0 110'
    for (let i = 0; i <= 70; i++) {
        const y =
            60 -
            depth * noise(i * 0.35, seed, seed) -
            26 * hash(i, seed, 1) * hash(i, 2, seed)
        path += `L${((i / 70) * 1000).toFixed(1)} ${y.toFixed(1)}`
    }
    return `${path}L1000 110Z`
}

const EDGES = [
    ['#0e163d', 1, 70],
    ['#f6b91b', 2, 58],
    ['#fffaf0', 3, 50],
    ['#f5ecd9', 4, 44],
].map(([colour, seed, depth]) => ({ colour, path: tornEdge(seed, depth) }))

/** The outline of a roughly cut piece of paper. */
function roughCut(i) {
    const near = (k, size) => `${(hash(i, k, 9) * size).toFixed(1)}%`
    const far = (k, size) => `${(100 - hash(i, k, 9) * size).toFixed(1)}%`
    return `polygon(${near(1, 9)} ${near(2, 9)}, ${far(3, 9)} ${near(4, 5)}, ${far(5, 5)} ${far(6, 9)}, ${near(7, 5)} ${far(8, 5)})`
}

function Links({ person }) {
    return person.links.map(({ label, href }) => (
        <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label}, ${person.name}`}
        >
            {label}
        </a>
    ))
}

function Everyone({ title, people, scene }) {
    return (
        <div>
            <h2>{title}</h2>
            <ul>
                {people.map((person, i) => (
                    <li key={person.name}>
                        <button type="button" data-go={`${scene}${i}`}>
                            {person.name}
                        </button>
                        <span>
                            <Links person={person} />
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

/**
 * Two scenes driven by the scroll: the coords as a red poster of particles, then the subcoords
 * as a paper collage laid over it. show.js moves whatever has a data- attribute here.
 */
export default function DevelopersStage({ members }) {
    const rootRef = useRef(null)
    const people = useMemo(() => peopleFrom(members), [members])
    const { coords, subcoords } = people

    // The sheet may answer after the show has begun. Only other faces or names start it again;
    // new links just appear.
    const shown = JSON.stringify(
        [coords, subcoords].map((list) => list.map(({ name, photo }) => [name, photo.src]))
    )
    const peopleRef = useRef(people)
    peopleRef.current = people
    useEffect(() => startShow(rootRef.current, peopleRef.current), [shown])

    return (
        <div
            ref={rootRef}
            className={styles.page}
            style={{ '--coords': coords.length, '--subcoords': subcoords.length }}
        >
            <h1 className={styles.srOnly}>Developers of Anwesha 2027</h1>
            <div className={styles.switch} data-switch>
                <button type="button" data-go="c" aria-current="true">
                    Coords
                </button>
                <button type="button" data-go="s" aria-current="false">
                    Subcoords
                </button>
            </div>

            <section className={styles.coords} aria-label="Coords" data-coords>
                <div className={styles.stage} data-stage>
                    <div className={styles.words} aria-hidden="true">
                        {['Coords', ...coords.map((p) => p.firstName)].map((word, i) => (
                            <div
                                key={word}
                                className={styles.word}
                                style={{ color: lookOf(i).word }}
                                data-word
                            >
                                {[...word.toUpperCase()].map((letter, k) => (
                                    <i key={k}>
                                        <b>{letter}</b>
                                    </i>
                                ))}
                            </div>
                        ))}
                    </div>
                    <canvas className={styles.canvas} aria-hidden="true" data-canvas />
                    <div
                        className={`${styles.caption} ${styles.terminal} ${mono.className}`}
                        data-intro
                    >
                        <h2>
                            <Typed text="Web and app team" />
                        </h2>
                        <p>
                            <Typed
                                text={`Led by ${COUNTS[coords.length] || coords.length} coords.`}
                            />
                        </p>
                    </div>
                    {coords.map((person, i) => {
                        const { ink, ground } = lookOf(i + 1)
                        return (
                            <div
                                key={person.name}
                                className={`${styles.caption} ${styles.later} ${i % 2 ? styles.right : ''}`}
                                style={{ '--ink': ink, '--ground': ground }}
                                data-caption
                            >
                                <h3>{person.name}</h3>
                                <p>Coord</p>
                                <div className={styles.links}>
                                    <Links person={person} />
                                </div>
                            </div>
                        )
                    })}
                    <div className={styles.hint} aria-hidden="true" data-hint>
                        Scroll <span />
                    </div>
                </div>
            </section>

            <section
                className={styles.subcoords}
                aria-label="Subcoords"
                data-subcoords
            >
                <div className={styles.paper} data-stage>
                    {EDGES.map(({ colour, path }, i) => (
                        <svg
                            key={colour}
                            className={styles.edge}
                            viewBox="0 0 1000 110"
                            preserveAspectRatio="none"
                            style={{ marginBottom: (EDGES.length - 1 - i) * 13 }}
                            aria-hidden="true"
                            data-edge
                        >
                            <path fill={colour} d={path} />
                            <rect y="104" width="1000" height="60" fill={colour} />
                        </svg>
                    ))}
                    <div className={styles.code} aria-hidden="true">
                        <div data-code>{CODE}</div>
                        <div data-code>{CODE}</div>
                    </div>
                    <div className={styles.title} aria-hidden="true" data-title>
                        {TITLE.map(([letter, sheet], i) => (
                            <span
                                key={i}
                                className={styles[sheet]}
                                style={{ clipPath: roughCut(i) }}
                            >
                                {letter}
                            </span>
                        ))}
                    </div>
                    {/* The same people are in the list below, with their links */}
                    <div className={styles.board} aria-hidden="true" data-board>
                        {subcoords.map((person, i) => (
                            <button
                                key={person.name}
                                type="button"
                                tabIndex={-1}
                                className={styles.cutout}
                                data-go={`s${i}`}
                                data-cutout
                            >
                                {Array.from({ length: STRIPS }, (_, k) => (
                                    <u key={k} />
                                ))}
                            </button>
                        ))}
                    </div>
                    {Array.from({ length: STARS }, (_, i) => (
                        <svg
                            key={i}
                            className={styles.star}
                            viewBox="-50 -50 100 100"
                            aria-hidden="true"
                            data-star
                        >
                            <path d={STAR} />
                        </svg>
                    ))}
                    {subcoords.map((person, i) => (
                        <div
                            key={person.name}
                            className={`${styles.label} ${styles.later} ${i % 2 ? styles.right : ''}`}
                            data-label
                        >
                            <div>
                                <h3>{person.name}</h3>
                                <p>Subcoord</p>
                                <div className={styles.links}>
                                    <Links person={person} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className={styles.everyone} aria-label="Everyone" data-everyone>
                <Everyone title="Coords" people={coords} scene="c" />
                <Everyone title="Subcoords" people={subcoords} scene="s" />
            </section>
        </div>
    )
}
