import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { Clock, MapPin } from 'lucide-react'
import { FestPage, WhenNear, festStyles } from '../components/FestPage'
import useNow from '../components/Fest/useNow'
import Calendar, { colourOf } from '../components/Schedule/Calendar'
import ComingSoon from '../components/Schedule/ComingSoon'
import ClockWall from '../components/Schedule/ClockWall'
import EventShelf from '../components/Schedule/EventShelf'
import Planner from '../components/Schedule/Planner'
import styles from '../components/Schedule/Schedule.module.css'
import { currentDay } from '../components/Schedule/scheduleData'
import useSchedule from '../components/Schedule/useSchedule'
import { loginUrl } from '../lib/api'
import { formatTime } from '../lib/fest'
import { useMyFest } from '../lib/useMyFest'

const EventCard = dynamic(() => import('../components/Schedule/EventCard'), {
    ssr: false,
})
const SponsorsStrip = dynamic(
    () => import('../components/Events/SponsorsStrip'),
    { ssr: false }
)

const PAGE_TITLE = 'Schedule | Anwesha 2027, IIT Patna'
const PAGE_DESCRIPTION =
    'What’s on at Anwesha 2027, day by day: event timings and venues at the annual socio-cultural festival of IIT Patna.'
const PAGE_URL = 'https://anwesha.iitp.ac.in/schedule'

const FILTERS = [
    { id: 'all', name: 'All' },
    { id: 'own', name: 'Your events' },
    { id: 'competition', name: 'Competitions' },
    { id: 'show', name: 'Shows' },
    { id: 'workshop', name: 'Workshops' },
]
const KEY = [
    { name: 'Competitions', colour: '#ffe9cf' },
    { name: 'Shows', colour: '#c79bf2' },
    { name: 'Workshops', colour: '#0a9aa6' },
]

export default function Schedule() {
    const { query } = useRouter()
    const { days, otherDates, ready, provisional } = useSchedule()
    const { registrations, enabled: signedIn } = useMyFest()
    const now = useNow(30000)
    const [picked, setPicked] = useState(null)
    const [filter, setFilter] = useState('all')
    const [openSlot, setOpenSlot] = useState(null)

    const today = ready ? currentDay(days, now) : null
    const byNumber = (number) => days.find((day) => day.number === number)
    const day =
        byNumber(picked) ||
        byNumber(Number(query.day)) ||
        byNumber(today) ||
        days[0]

    const ownIds = useMemo(
        () => new Set((registrations || []).map(({ id }) => id)),
        [registrations]
    )
    // Signing out while "Your events" is chosen
    const shown = filter === 'own' && !signedIn ? 'all' : filter
    const { slots, untimed } = useMemo(() => {
        const list = day.slots.filter(
            (slot) =>
                shown === 'all' ||
                (shown === 'own' ? ownIds.has(slot.id) : slot.kind === shown)
        )
        list.sort((a, b) => (a.begin ?? 99) - (b.begin ?? 99))
        return {
            slots: list,
            untimed: list.filter((slot) => typeof slot.begin !== 'number'),
        }
    }, [day, shown, ownIds])

    // Only once nothing has a time, not when a single day is empty
    // const noTimes = ready && days.every((entry) => entry.count === 0)
    const soon = ready && day.count === 0
    const hasOwn = day.slots.some((slot) => ownIds.has(slot.id))

    return (
        <div className={styles.night}>
            <ClockWall colour={colourOf(days.indexOf(day))} turn={day.number} />
            <FestPage motionKey={ready ? 'ready' : ''} className={styles.clear}>
                <Head>
                    <title>{PAGE_TITLE}</title>
                    <meta name="description" content={PAGE_DESCRIPTION} />
                    <link rel="canonical" href={PAGE_URL} key="canonical" />
                    <meta property="og:url" content={PAGE_URL} key="og:url" />
                    <meta
                        property="og:title"
                        content={PAGE_TITLE}
                        key="og:title"
                    />
                    <meta
                        property="og:description"
                        content={PAGE_DESCRIPTION}
                        key="og:description"
                    />
                    <meta
                        name="twitter:title"
                        content={PAGE_TITLE}
                        key="twitter:title"
                    />
                    <meta
                        name="twitter:description"
                        content={PAGE_DESCRIPTION}
                        key="twitter:description"
                    />
                </Head>

                <>
                    <header className={`${styles.head} ${festStyles.opens}`}>
                        <h1>Schedule</h1>
                        <p className={styles.zone}>
                            <Clock size={18} aria-hidden="true" />
                            All times are in IST (UTC+5:30)
                            {today && `. It is ${formatTime(now)} now.`}
                        </p>
                    </header>

                    <div className={`${festStyles.dark} ${styles.body}`}>
                        <Calendar
                            days={days}
                            selected={day}
                            ready={ready}
                            now={now}
                            ownIds={ownIds}
                            onSelect={setPicked}
                        >
                            {!soon && (
                                <div
                                    className={styles.chips}
                                    role="group"
                                    data-still
                                    aria-label="Show"
                                >
                                    {FILTERS.filter(
                                        ({ id }) => id !== 'own' || signedIn
                                    ).map(({ id, name }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            aria-pressed={shown === id}
                                            onClick={() => setFilter(id)}
                                        >
                                            {name}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {provisional && !soon && (
                                <p
                                    className={`${festStyles.warn} ${styles.early}`}
                                >
                                    These times are not final. The final
                                    schedule will show here as soon as it is
                                    out.
                                </p>
                            )}
                            {ready && !signedIn && !soon && (
                                <p className={styles.hint}>
                                    <Link
                                        className={festStyles.link}
                                        href={loginUrl('/schedule')}
                                    >
                                        Sign in
                                    </Link>{' '}
                                    to see your own events in orange.
                                </p>
                            )}
                            {!ready ? (
                                <div className={styles.waiting} role="status">
                                    <span className={festStyles.unseen}>
                                        Loading the schedule
                                    </span>
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                </div>
                            ) : soon ? (
                                <ComingSoon day={day} />
                            ) : slots.length === 0 ? (
                                <div className={styles.none}>
                                    <p>
                                        {shown === 'own'
                                            ? 'You have not joined anything on this day.'
                                            : 'Nothing of this kind on this day.'}
                                    </p>
                                    <button
                                        type="button"
                                        className={festStyles.button}
                                        onClick={() => setFilter('all')}
                                    >
                                        Show all events
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <Planner
                                        key={`${day.number}-${shown}`}
                                        day={day}
                                        slots={slots}
                                        now={now}
                                        ownIds={ownIds}
                                        onOpen={setOpenSlot}
                                    />
                                    {untimed.length > 0 && (
                                        <div className={styles.untimed}>
                                            <h3>Time not fixed yet</h3>
                                            <ul>
                                                {untimed.map((slot) => (
                                                    <li key={slot.id}>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setOpenSlot(
                                                                    slot
                                                                )
                                                            }
                                                        >
                                                            {slot.title}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    <ul className={styles.key}>
                                        {(hasOwn
                                            ? [
                                                  {
                                                      name: 'Your events',
                                                      colour: '#ffa31a',
                                                  },
                                                  ...KEY,
                                              ]
                                            : KEY
                                        ).map(({ name, colour }) => (
                                            <li key={name}>
                                                <i
                                                    style={{
                                                        background: colour,
                                                    }}
                                                />
                                                {name}
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </Calendar>

                        {ready && (
                            <>
                                {/* Hidden until the schedule is out. To show them again, also bring back `noTimes` above, and `online` and
`unslotted` from useSchedule.
<EventShelf
                                    id="unslotted"
                                    status="Time soon"
                                    heading={
                                        noTimes
                                            ? 'The times are not out yet'
                                            : 'Waiting for a time'
                                    }
                                    note={
                                        noTimes
                                            ? 'We are still fixing the times and places. These events are confirmed.'
                                            : 'These events are confirmed. We are still fixing when they start.'
                                    }
                                    items={unslotted}
                                />
                                <EventShelf
                                    id="online"
                                    status="Online"
                                    heading="Online events"
                                    note={
                                        online.some((item) => item.note)
                                            ? 'Enter from anywhere.'
                                            : 'Enter from anywhere. The dates will be announced.'
                                    }
                                    items={online}
                                /> */}
                                <EventShelf
                                    id="other-dates"
                                    status="On campus"
                                    heading="On other dates"
                                    items={otherDates}
                                />
                            </>
                        )}

                        <section className={styles.way} aria-labelledby="way">
                            <div>
                                <h2 id="way" className={festStyles.title}>
                                    Find your way
                                </h2>
                                <p>
                                    Walk around the campus in 3D before you
                                    come, and see where everything is.
                                </p>
                                {ready && day.venues.length > 0 && (
                                    <>
                                        <h3>Places on day {day.number}</h3>
                                        <ul>
                                            {day.venues.map((venue) => (
                                                <li key={venue}>
                                                    <MapPin
                                                        size={15}
                                                        aria-hidden="true"
                                                    />
                                                    {venue}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                                <Link className={festStyles.big} href="/map">
                                    Open the campus map
                                </Link>
                                <Link
                                    className={`${festStyles.link} ${festStyles.light}`}
                                    href="/profile"
                                >
                                    Go to my profile
                                </Link>
                            </div>
                            <Link
                                className={styles.campus}
                                href="/map"
                                tabIndex={-1}
                                aria-hidden="true"
                            >
                                <Image
                                    src="/schedule/campus.webp"
                                    alt=""
                                    width={1500}
                                    height={795}
                                    // Loaded directly: Vercel's optimizer answers 402 once its quota is used up.
                                    unoptimized
                                />
                                <small>Map data © OpenStreetMap</small>
                            </Link>
                        </section>
                    </div>

                    <WhenNear height={260}>
                        <SponsorsStrip />
                    </WhenNear>
                </>

                {openSlot && (
                    <EventCard
                        key={openSlot.id}
                        slot={openSlot}
                        day={day}
                        now={now}
                        ownIds={ownIds}
                        onClose={() => setOpenSlot(null)}
                    />
                )}
            </FestPage>
        </div>
    )
}
