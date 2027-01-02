import { useMemo, useState } from 'react'
import { cutoutsOf } from './portraits'
import styles from './Team.module.css'

/**
 * Stands the committees like a group photo. Each row is offset by half a place, so everyone
 * behind looks out between two people in front. The first committee takes the middle of the
 * front row; the others gather around it, on whichever side has more places left.
 * `rowSizes` runs from the front row to the back, `distance` tells which places fill first.
 */
function arrange(teams, rowSizes, distance) {
    const widest = Math.max(...rowSizes)
    const places = rowSizes.flatMap((size, row) =>
        Array.from({ length: size }, (_, i) => ({
            row,
            // Places from the middle, negative on the left
            at: i - (size - 1) / 2,
        }))
    )
    const [centre = [], ...others] = teams
    const middle = places
        .filter(({ row }) => row === 0)
        .sort((a, b) => Math.abs(a.at) - Math.abs(b.at))
        .slice(0, centre.length)
        .sort((a, b) => a.at - b.at)

    const count = others.flat().length
    const free = places
        .filter((place) => !middle.includes(place))
        .sort((a, b) => distance(a) - distance(b))
        .slice(0, count)
    const sides = [
        free.filter(({ at }) => at < 0),
        free.filter(({ at }) => at >= 0),
    ]

    const spots = new Map()
    // Neighbours of the first committee step aside a little, less so further out
    const aside = ({ row, at }, lead) =>
        row > 0
            ? 0
            : lead
            ? Math.sign(at) * 0.12
            : Math.sign(at) * 0.55 * (1 - Math.abs(at) / (rowSizes[0] / 2))
    const stand = (person, { row, at }, lead) =>
        spots.set(person, {
            row,
            x: (at + aside({ row, at }, lead)) / widest,
            lead: lead ? 1 : 0,
            // Those nearer the middle stand in front of their neighbours
            depth:
                (rowSizes.length - row) * 100 +
                (lead ? 50 : -Math.round(Math.abs(at))),
        })
    centre.forEach((person, i) => stand(person, middle[i], true))
    others.forEach((team) => {
        const [near, far] = [...sides].sort((a, b) => b.length - a.length)
        team.forEach((person) =>
            stand(person, (near.length ? near : far).shift())
        )
    })
    return spots
}

// [who, stands just left of whom]
const LEFT_OF = [['Disha Mulchandani', 'Devyani Mude']]
// On phones, two people who take each other's place, by the start of their names
const SWAPS = [['Sanvidhan', 'Mayank']]

function swapPlaces(spots, one, two) {
    const find = (name) =>
        [...spots.keys()].find((person) => person.name.startsWith(name))
    const [a, b] = [find(one), find(two)]
    if (!a || !b) return
    const place = spots.get(a)
    spots.set(a, spots.get(b))
    spots.set(b, place)
}

/** Moves someone along their row to just left of a teammate; those between shift one place. */
function moveLeftOf(spots, name, mate) {
    const people = [...spots.keys()]
    const who = people.find((person) => person.name === name)
    const next = people.find((person) => person.name === mate)
    if (!who || !next || spots.get(who).row !== spots.get(next).row) return
    const row = people
        .filter((person) => spots.get(person).row === spots.get(who).row)
        .sort((a, b) => spots.get(a).x - spots.get(b).x)
    const places = row.map((person) => spots.get(person))
    row.splice(row.indexOf(who), 1)
    row.splice(row.indexOf(next), 0, who)
    row.forEach((person, i) => spots.set(person, places[i]))
}

/** On phones, gives someone the place just left of a teammate; whoever stood there takes theirs. */
function swapLeftOf(spots, name, mate) {
    const people = [...spots.keys()]
    const who = people.find((person) => person.name === name)
    const next = people.find((person) => person.name === mate)
    if (!who || !next) return
    const { row, x } = spots.get(next)
    const other = people
        .filter((person) => spots.get(person).row === row)
        .filter((person) => spots.get(person).x < x)
        .sort((a, b) => spots.get(b).x - spots.get(a).x)[0]
    if (!other || other === who) return
    const place = spots.get(other)
    const freed = spots.get(who)
    spots.set(who, place)
    // The newcomer goes to the end of the row and the one there moves in, so both faces stay free
    const end = people
        .filter(
            (person) => person !== who && spots.get(person).row === freed.row
        )
        .filter((person) => spots.get(person).x / freed.x > 1)
        .sort((a, b) => Math.abs(spots.get(b).x) - Math.abs(spots.get(a).x))[0]
    spots.set(other, end ? spots.get(end) : freed)
    if (end) spots.set(end, freed)
}

/** Three rows, each one place longer than the row in front */
function wideRows(count) {
    const front = Math.max(2, Math.ceil((count - 3) / 6) * 2)
    return [front, front + 1, front + 2]
}

/** Rows of six and seven by turns */
function narrowRows(count) {
    const rows = []
    for (let left = count; left > 0; left -= rows[rows.length - 1])
        rows.push(rows.length % 2 ? 7 : 6)
    return rows
}

/** The whole team as one black and white group photo. Pointing at someone gives their name. */
export default function TeamHero({ sections }) {
    const [who, setWho] = useState(null)

    const { people, rows } = useMemo(() => {
        // In the photo, web stands beside the fest coordinators
        const place = ({ key }) => ['festcoord', 'web'].indexOf(key) + 1 || 3
        const teams = [...sections]
            .sort((a, b) => place(a) - place(b))
            .map((section) =>
                section.members
                    .map((member) => ({
                        name: member.name.trim(),
                        team: `${section.titleLine1} ${section.titleLine2}`.trim(),
                        cutouts: cutoutsOf(member),
                    }))
                    .filter((person) => person.cutouts)
            )
            .filter((team) => team.length > 0)
        const count = teams.flat().length
        const rows = narrowRows(count)
        const wide = arrange(
            teams,
            wideRows(count),
            ({ row, at }) => Math.abs(at) + row / 2
        )
        LEFT_OF.forEach(([name, mate]) => moveLeftOf(wide, name, mate))
        const narrow = arrange(
            teams,
            rows,
            ({ row, at }) => row * 10 + Math.abs(at)
        )
        LEFT_OF.forEach(([name, mate]) => swapLeftOf(narrow, name, mate))
        SWAPS.forEach(([one, two]) => swapPlaces(narrow, one, two))
        return {
            // Room for the usual team while the list is still loading
            rows: rows.length || 6,
            people: teams.flat().map((person) => {
                const [faceX, faceY, faceHeight, light, lift = 0] =
                    person.cutouts.face
                const w = wide.get(person)
                const n = narrow.get(person)
                return {
                    ...person,
                    style: {
                        '--face-x': faceX,
                        '--face-y': faceY,
                        '--face-h': faceHeight,
                        '--light': light,
                        '--lift': lift,
                        '--lead': w.lead,
                        '--x': w.x,
                        '--row': w.row,
                        '--z': w.depth,
                        '--nx': n.x,
                        '--nrow': n.row,
                        '--nz': n.depth,
                    },
                }
            }),
        }
    }, [sections])

    return (
        <section className={styles.hero}>
            <div className={styles.heroText}>
                <h1>Team Anwesha</h1>
                <p>
                    {who ? (
                        <>
                            <b>{who.name}</b>, {who.team}
                        </>
                    ) : (
                        'From the ordinary to the extraordinary'
                    )}
                </p>
            </div>
            {/* Everyone is listed with their name further down the page */}
            <div
                className={styles.group}
                style={{ '--group-nrows': rows }}
                aria-hidden="true"
                // A lifted finger also counts as leaving, but the name should stay
                onPointerLeave={(e) =>
                    e.pointerType === 'mouse' && setWho(null)
                }
            >
                {people.map((person) => (
                    <div
                        key={person.cutouts.small}
                        className={styles.person}
                        style={person.style}
                        data-lit={who === person ? '' : undefined}
                        data-with={who?.team === person.team ? '' : undefined}
                    >
                        <img
                            src={person.cutouts.small}
                            alt=""
                            width={240}
                            height={389}
                            decoding="async"
                            draggable={false}
                            onError={(e) => {
                                if (!e.target.src.endsWith(person.cutouts.full))
                                    e.target.src = person.cutouts.full
                            }}
                        />
                        <span
                            className={styles.face}
                            onPointerEnter={() => setWho(person)}
                            onPointerDown={() => setWho(person)}
                        />
                    </div>
                ))}
            </div>
        </section>
    )
}
