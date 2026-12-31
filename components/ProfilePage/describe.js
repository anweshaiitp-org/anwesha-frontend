import { isUnderReview } from '../../lib/externalPayment'
import { formatDateTime, formatINR, istDateKey } from '../../lib/fest'
import { hoursOnDay } from '../Schedule/scheduleData'
import { clashOf, clock, isPast, isToday, stateOf } from '../Schedule/times'

/* What the profile says to this person right now. Everything comes in as an argument, so every case can be tested. */

const DAY_MS = 86400000
const PASSES = '/anweshapass'
const VALID_PASS = ['ACTIVE', 'PAYMENT_DUE']

const KIND_LABEL = {
    leader: 'Contingent leader',
    member: 'Contingent member',
    group: 'Group member',
    event: 'Event only',
    individual: '',
}

const joinWords = (words) =>
    words.length < 2
        ? words.join('')
        : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

const countdownOf = (days, now) => {
    const dated = days.filter((day) => day.key)
    if (dated.length === 0) return 'Dates to be announced'
    const today = dated.find((day) => isToday(day, now))
    if (today) return `Day ${today.number} is today`
    if (dated.every((day) => isPast(day, now))) return 'Anwesha 2027 is over'
    const next = dated.find((day) => !isPast(day, now))
    const left = Math.round(
        (Date.parse(next.key) - Date.parse(istDateKey(now))) / DAY_MS
    )
    if (next !== dated[0]) return `Day ${next.number} is next`
    return left <= 1 ? 'The fest starts tomorrow' : `${left} days to the fest`
}

const kindOf = (memberships, pass, events) => {
    const has = (type, role) =>
        memberships.some(
            (entry) =>
                entry.form_type === type && (!role || entry.role === role)
        )
    if (has('CONTINGENT', 'LEADER')) return 'leader'
    if (has('CONTINGENT')) return 'member'
    if (has('GROUP')) return 'group'
    return !pass && events.length > 0 ? 'event' : 'individual'
}

/** The person's events on each fest day, and those that belong to no fest day or have no time yet. */
export const placeEvents = (registrations, days, now, kind) => {
    const priceOf = (event) => {
        if (event.due)
            return event.fee > 0
                ? { text: `${formatINR(event.fee)} to pay`, tone: 'due' }
                : { text: 'Not confirmed yet', tone: 'due' }
        if (event.paid > 0) return { text: 'Paid', tone: 'ok' }
        if (kind === 'leader' || kind === 'member')
            return { text: 'Free for contingents', tone: 'ok' }
        if (kind === 'group') return { text: 'Paid by your group', tone: 'ok' }
        return { text: 'Joined', tone: 'ok' }
    }
    const placed = new Set()
    const byDay = days.map((day) => {
        const items = registrations
            .map((event) => {
                const hours = hoursOnDay(
                    day.key,
                    event.start_time,
                    event.end_time
                )
                if (!hours) return null
                placed.add(event.key)
                return { ...event, ...hours }
            })
            .filter(Boolean)
            .sort((a, b) => a.begin - b.begin)
        return {
            day,
            items: items.map((item) => {
                const state = stateOf(item, day, now)
                const clash = state === 'later' && clashOf(item, items)
                const label =
                    state === 'over' && !item.due
                        ? { text: 'Finished', tone: '' }
                        : state === 'now' && !item.due
                        ? { text: 'On now', tone: 'live' }
                        : priceOf(item)
                return {
                    ...item,
                    state,
                    label,
                    clash: clash ? clash.title : '',
                }
            }),
        }
    })
    const others = registrations
        .filter((event) => !placed.has(event.key))
        .map((event) => ({ ...event, label: priceOf(event) }))
    return { byDay, others }
}

const UPLOAD = {
    id: 'upload',
    title: 'Upload your ID cards',
    text: 'We need your Aadhaar card and college ID before we can open your ticket.',
    action: { label: 'Upload my ID cards', run: 'upload' },
}
const AGAIN = {
    id: 'upload',
    wrong: true,
    title: 'Upload your ID cards again',
    text: 'We could not accept the last ones. Use clear copies where every word can be read.',
    action: { label: 'Upload them again', run: 'upload' },
}

/** The one thing that matters most now. The first that fits wins. */
const nextStep = ({
    kind,
    order,
    review,
    holds,
    pass,
    idStatus,
    due,
    ticket,
    team,
    passesLive,
}) => {
    if (ticket?.reason === 'TICKET_REVOKED')
        return {
            id: 'ticket',
            wrong: true,
            title: 'Your ticket is closed',
            text: 'The Anwesha team closed this ticket. Write to us if you think this is a mistake.',
            action: { label: 'Write to us', href: 'mailto:anwesha@iitp.ac.in' },
        }
    if (review)
        return {
            id: 'pay',
            waiting: true,
            title: 'We are checking your payment',
            text: 'You have done your part. Your booking shows here as soon as we have checked it.',
            action: {
                label: 'See my payment',
                href: `/pay/${encodeURIComponent(review.payment_review_id)}`,
            },
        }
    if (order)
        return {
            id: 'pay',
            title: 'Finish your payment',
            text: `We keep your booking until ${formatDateTime(
                order.hold_expires_at
            )}.`,
            action: {
                label: `Pay ${formatINR(order.total_amount)}`,
                run: 'order',
                orderId: order.order_id,
            },
        }
    if (holds && idStatus === 'REJECTED') return AGAIN
    if (holds && idStatus === 'REQUESTED') return UPLOAD
    if (due)
        return {
            id: 'pay',
            title: `Pay for ${due.title}`,
            text: due.fee
                ? `Your place is confirmed when you pay the ${formatINR(
                      due.fee
                  )} fee.`
                : 'Your place is confirmed when you pay the fee.',
            action: {
                label: due.fee ? `Pay ${formatINR(due.fee)}` : 'Pay now',
                run: 'event',
                event: due,
            },
        }
    if (!holds) {
        if (kind === 'individual')
            return passesLive
                ? {
                      id: 'pass',
                      title: 'Get your fest pass',
                      text: 'You need it to enter the fest on all 3 days.',
                      action: {
                          label: 'Get my pass',
                          href: `${PASSES}#passes`,
                      },
                  }
                : {
                      id: 'pass',
                      waiting: true,
                      title: 'Passes open soon',
                      text: 'You need a pass to enter the fest on all 3 days. They are not on sale yet.',
                      action: { label: 'See what you get', href: PASSES },
                  }
        return {
            id: 'pass',
            waiting: true,
            title: 'We are preparing your pass',
            text: 'You have done your part. Your pass shows here in a short while.',
        }
    }
    if (kind === 'leader' && team && team.members < 2)
        return {
            id: 'members',
            title: 'Add your members',
            text: 'Send your team the member form, or add them on the leader page.',
            action: { label: 'Open the leader page', href: team.href },
        }
    if (kind === 'leader' && team && team.entries === 0)
        return {
            id: 'events',
            title: 'Enter your team into events',
            text: 'Every event is free for your contingent. Choose who takes part in each one.',
            action: { label: 'Open the leader page', href: team.href },
        }
    if (idStatus === 'VERIFIED')
        return {
            id: 'ticket',
            waiting: true,
            title: 'Your ID is checked',
            text: 'You have done everything. Your ticket shows here as soon as we open the tickets.',
        }
    if (idStatus === 'UPLOADED')
        return {
            id: 'check',
            waiting: true,
            title: 'We are checking your ID',
            text: 'You have done your part. We send you an email when it is checked.',
        }
    return {
        id: 'upload',
        waiting: true,
        title: pass ? 'You have your pass' : 'You have joined an event',
        text: 'Next we ask for your Aadhaar card and college ID. We send you an email when you can upload them.',
    }
}

const stepsOf = ({
    kind,
    pass,
    idStatus,
    due,
    paidEvent,
    order,
    review,
    events,
    team,
    open,
}) => {
    const uploaded = ['UPLOADED', 'VERIFIED'].includes(idStatus)
    const upload = {
        id: 'upload',
        name: 'Upload your ID cards',
        done: uploaded,
    }
    const paying = order || review
    const pay = due
        ? [{ id: 'pay', name: `Pay for ${due.title}`, done: false }]
        : paidEvent && kind === 'event'
        ? [{ id: 'pay', name: `Pay for ${paidEvent.title}`, done: true }]
        : []
    const middle = {
        individual: [
            { id: 'account', name: 'Create your account', done: true },
            {
                id: paying ? 'pay' : 'pass',
                name: 'Get your 3-day pass',
                done: Boolean(pass),
            },
            upload,
            ...pay,
        ],
        event: [
            { id: 'join', name: 'Join an event', done: true },
            ...pay,
            upload,
        ],
        group: [
            { id: 'form', name: 'Fill in the group form', done: true },
            { id: 'pass', name: 'Your group pays', done: Boolean(pass) },
            ...(uploaded ? [] : [upload]),
            ...pay,
        ],
        member: [
            { id: 'form', name: 'Fill in the contingent form', done: true },
            {
                id: 'events',
                name: 'Your leader enters you into events',
                done: events.length > 0,
            },
            ...(uploaded ? [] : [upload]),
        ],
        leader: [
            { id: 'form', name: 'Fill in the leader form', done: true },
            {
                id: 'members',
                name: 'Add your members',
                done: Boolean(team && team.members > 1),
            },
            {
                id: 'events',
                name: 'Enter your team into events',
                done: Boolean(team && team.entries > 0),
            },
            ...(uploaded ? [] : [upload]),
        ],
    }[kind]
    return [
        ...middle,
        {
            id: 'check',
            name: 'We check your ID',
            done: idStatus === 'VERIFIED',
        },
        { id: 'ticket', name: 'Your ticket opens', done: open },
    ]
}

const passOf = ({
    kind,
    pass,
    oldPass,
    events,
    eventDays,
    due,
    idStatus,
    ticket,
    dates,
}) => {
    const wait =
        ticket?.reason === 'TICKET_REVOKED'
            ? 'Ticket closed'
            : idStatus === 'VERIFIED'
            ? 'Ticket opens soon'
            : 'Ticket opens after ID check'
    if (pass)
        return {
            name: '3-day pass',
            note: kind === 'group' ? 'Paid by your group' : dates,
            stub:
                pass.status === 'PAYMENT_DUE' && wait !== 'Ticket closed'
                    ? 'Your college pays'
                    : wait,
        }
    if (kind === 'event') {
        const many = events.length > 1
        return {
            name: eventDays.length
                ? `Day ${joinWords(eventDays.map(String))} entry`
                : 'Event entry',
            note: many
                ? `For ${events.length} events`
                : `For ${events[0].title}`,
            stub:
                events.every((event) => event.due) && due
                    ? 'Opens after you pay'
                    : wait,
        }
    }
    const state = { CANCELLED: 'Pass cancelled', REVOKED: 'Pass closed' }[
        oldPass?.status
    ]
    return {
        none: true,
        name: state || 'No pass yet',
        note: 'One pass covers all 3 days',
        stub: dates || 'Dates soon',
    }
}

const teamOf = ({ kind, membership, team, holds }) => {
    if (membership) {
        const name =
            membership.title || membership.target_college || 'Your team'
        if (kind === 'group')
            return {
                label: 'Your group',
                name,
                note: 'You have nothing to pay for your pass.',
            }
        if (kind === 'member')
            return {
                label: 'Your team',
                name,
                note: 'Ask your leader to change your events.',
            }
        return {
            label: 'Your team',
            name,
            note: team?.members
                ? `${team.members} ${
                      team.members === 1 ? 'member has' : 'members have'
                  } joined.`
                : 'Add members and choose events on the leader page.',
            action: {
                label: 'Open the leader page',
                href: `/portal/${membership.form_id}`,
            },
        }
    }
    if (kind === 'individual' && !holds)
        return {
            label: 'Coming with your college?',
            name: 'Bring a contingent',
            note: 'One team, every event free.',
            action: { label: 'Ask for a contingent', href: `${PASSES}#teams` },
        }
    return null
}

const stayOf = ({ kind, pass, stay, stayLive }) => {
    if (stay) {
        const hostel = { FEMALE: 'women’s', MALE: 'men’s' }[stay.gender]
        const where = hostel ? `In the ${hostel} hostel. ` : ''
        return {
            name: 'A bed for all 3 days',
            note:
                kind === 'leader' || kind === 'member'
                    ? `${where}Included for every member of your contingent.`
                    : `${where}Bring your college ID to check in.`,
        }
    }
    if (pass)
        return {
            name: 'No bed booked',
            note: stayLive
                ? 'You can add a bed for all 3 days.'
                : 'Accommodation is not on sale right now.',
            action: stayLive
                ? { label: 'Add a bed', href: `${PASSES}#stay` }
                : null,
        }
    return {
        name: 'No bed booked',
        note:
            kind === 'event'
                ? 'You need a 3-day pass to book a bed.'
                : 'You can add one when you get your pass.',
        action:
            kind === 'event' && stayLive
                ? { label: 'Get a 3-day pass', href: `${PASSES}#passes` }
                : null,
    }
}

const emptyDayOf = (kind) =>
    ({
        event: {
            title: 'Nothing here yet',
            link: 'Find an event',
            href: '/events',
        },
        member: {
            title: 'No event on this day',
            text: 'Your leader chooses your events.',
        },
        leader: {
            title: 'No event on this day',
            text: 'You can take part too. Choose events on the leader page.',
        },
    }[kind] || {
        title: 'Nothing planned yet',
        link: 'Find an event',
        href: '/events',
    })

const ID_TEXT = {
    VERIFIED: 'Checked',
    UPLOADED: 'Being checked',
    REJECTED: 'Not accepted',
    REQUESTED: 'Not uploaded yet',
}

/** What to do today, for someone whose ticket is open. */
const todayPlan = (today, items, schedule) => {
    const keep = 'Keep your ticket and college ID card with you.'
    const at = (item) => (item.venue ? `${item.venue}. ` : '')
    const now = items.find((item) => item.state === 'now')
    const next = items.find((item) => item.state === 'later')
    const list = items.length
        ? items
        : today.slots
              .map((slot) => ({
                  ...slot,
                  state: stateOf(slot, today, schedule.now),
              }))
              .filter((slot) => slot.state === 'later')
              .slice(0, 4)
    const steps = list.map((item) => ({
        name: item.title,
        look:
            item.state === 'over' ? 'done' : item.state === 'now' ? 'now' : '',
        state:
            item.state === 'over'
                ? 'Finished'
                : item.state === 'now'
                ? 'On now'
                : clock(item.begin),
    }))
    const said = now
        ? { title: `${now.title} is on now`, text: `${at(now)}${keep}` }
        : next
        ? {
              title: `${next.title} starts at ${clock(next.begin)}`,
              text: `${next.venue ? `Go to ${next.venue}. ` : ''}${keep}`,
          }
        : items.length
        ? {
              title: 'Your events today are over',
              text: 'There is more to see. Look at what is on below.',
          }
        : {
              title: `Enjoy day ${today.number}`,
              text: 'You have no event of your own today. Look at what is on below.',
          }
    return {
        ...said,
        steps,
        listTitle: steps.length
            ? items.length
                ? 'Your events today'
                : 'Next on campus'
            : '',
    }
}

export default function describe({
    user,
    me,
    registrations,
    ticket,
    team,
    days,
    dateRange,
    now,
    passesLive,
    stayLive,
}) {
    const memberships = me?.memberships || []
    const oldPass = me?.entitlement?.pass || null
    const pass = VALID_PASS.includes(oldPass?.status) ? oldPass : null
    const stayRecord = me?.entitlement?.accommodation || null
    const stay = VALID_PASS.includes(stayRecord?.status) ? stayRecord : null
    const events = registrations || []
    const kind = kindOf(memberships, pass, events)
    const membership = memberships.find(
        (entry) =>
            entry.form_type === (kind === 'group' ? 'GROUP' : 'CONTINGENT') &&
            (kind !== 'leader' || entry.role === 'LEADER')
    )
    const idStatus = me?.profile?.id_card_status || user.id_card_status || ''
    const websiteOrders = (me?.orders || []).filter(
        (order) => order.channel === 'WEBSITE'
    )
    const review = websiteOrders.find(isUnderReview)
    const order = websiteOrders.find(
        (entry) =>
            entry.status === 'PENDING_PAYMENT' &&
            !entry.payment_review_id &&
            new Date(entry.hold_expires_at).getTime() > now
    )
    const due = events.find((event) => event.due)
    const holds = Boolean(pass) || events.some((event) => !event.due)
    const open = Boolean(ticket?.available && ticket.link)

    const { byDay, others } = placeEvents(events, days, now, kind)
    const eventDays = byDay
        .filter(({ items }) => items.length)
        .map(({ day }) => day.number)
    const today = days.find((day) => isToday(day, now)) || null
    const over =
        days.some((day) => day.key) &&
        days.every((day) => !day.key || isPast(day, now))
    // An event ticket is only for the days of those events
    const used =
        open &&
        !pass &&
        today &&
        eventDays.length > 0 &&
        today.number > Math.max(...eventDays)

    const facts = {
        kind,
        pass,
        oldPass,
        stay,
        order,
        review,
        holds,
        idStatus,
        due,
        ticket,
        events,
        open,
        team,
        membership,
        passesLive,
        stayLive,
        eventDays,
        dates: dateRange,
        paidEvent: events.find((event) => event.paid > 0),
    }
    const steps = stepsOf(facts)
    const next = open ? { id: '' } : nextStep(facts)
    const at = Math.max(
        0,
        steps.some((step) => step.id === next.id && !step.done)
            ? steps.findIndex((step) => step.id === next.id && !step.done)
            : steps.findIndex((step) => !step.done)
    )

    const result = {
        kind,
        kindLabel: KIND_LABEL[kind],
        countdown: countdownOf(days, now),
        progress: open
            ? 1
            : steps.filter((step) => step.done).length / steps.length,
        title: next.title,
        text: next.text,
        action: next.action || null,
        listTitle: 'Your steps',
        steps: steps.map((step, i) => ({
            name: step.name,
            look: step.done ? 'done' : i === at ? 'now' : '',
            state: step.done
                ? 'Done'
                : i !== at
                ? ''
                : next.waiting
                ? 'Our turn'
                : next.wrong
                ? 'Try again'
                : 'Next',
        })),
        pass: open ? null : passOf(facts),
        warn:
            today && !open && holds
                ? 'The fest is on, but you cannot enter until your ticket opens.'
                : '',
        ticketLink: open && !used && !over ? ticket.link : '',
        byDay,
        others,
        eventDays,
        emptyDay: emptyDayOf(kind),
        offTicket: (day) =>
            kind === 'event' &&
            eventDays.length > 0 &&
            !eventDays.includes(day.number),
        team: teamOf(facts),
        stay: stayOf(facts),
        locked: idStatus === 'VERIFIED',
        idText: ID_TEXT[idStatus] || 'Not needed yet',
    }

    if (over)
        return {
            ...result,
            title: 'Thank you for coming',
            text: 'Anwesha 2027 is over. We hope to see you again next year.',
            action: { label: 'See the photos', href: '/gallery' },
            listTitle: '',
            steps: [],
            pass: null,
            warn: '',
            progress: 1,
        }
    if (used)
        return {
            ...result,
            title: `Your ticket was for day ${joinWords(
                eventDays.map(String)
            )}`,
            text: 'You need a 3-day pass to enter today.',
            action: { label: 'See the passes', href: `${PASSES}#passes` },
            listTitle: '',
            steps: [],
            pass: { ...passOf(facts), none: true, stub: 'Used' },
        }
    if (open) {
        const action = { label: 'See my ticket', run: 'ticket' }
        if (today) {
            const mine = byDay.find(({ day }) => day === today).items
            return { ...result, ...todayPlan(today, mine, { now }), action }
        }
        return {
            ...result,
            title:
                kind === 'leader'
                    ? 'Your team is ready'
                    : kind === 'event' && events.length === 1
                    ? `You are ready for ${events[0].title}`
                    : 'You are ready for the fest',
            text:
                kind === 'leader'
                    ? 'Each member shows their own ticket and college ID card at the gate.'
                    : 'Show your ticket and your college ID card at the gate.',
            action,
        }
    }
    return result
}
