import { formatINR } from '../../../lib/fest'

export const CONTACT_EMAIL = 'anwesha@iitp.ac.in'

const IST = { timeZone: 'Asia/Kolkata' }

const longDate = (value) =>
    new Date(value).toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'long', year: 'numeric' })

const dateAndTime = (value) => {
    if (!value || Number.isNaN(new Date(value).getTime())) return ''
    return `${longDate(value)}, ${new Date(value).toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', minute: '2-digit' })}`
}

/** "7 to 9 February 2027", from the days the team has set. Empty while there are none. */
export const festDates = (days = []) => {
    const dates = days.map((day) => day.opens_at).filter(Boolean).sort()
    if (dates.length === 0) return ''
    const first = longDate(dates[0])
    const last = longDate(dates[dates.length - 1])
    if (first === last) return first
    const [day, ...month] = first.split(' ')
    return last.endsWith(month.join(' ')) ? `${day} to ${last}` : `${first} to ${last}`
}

const seatsText = (form, spotsLeft, isLeader) => {
    if (!form.max_capacity) return ''
    if (isLeader) return `${form.max_capacity} places`
    return `${spotsLeft} of ${form.max_capacity} places left`
}

const KIND = {
    group: 'Group registration',
    event: 'Event registration',
    leader: 'Contingent leader',
    member: 'Contingent member',
}

const eventFeeText = (form) => {
    if (form.is_prepaid) return 'The fee is already paid, so you only fill in your details.'
    if (!form.total_amount) return ''
    return `The fee is ${formatINR(form.total_amount)} per person. You pay it after you submit this form.`
}

const INTRO = {
    group: () => 'Your group has already paid, so you only fill in your own details.',
    event: eventFeeText,
    leader: () => 'You are the first member and you look after the others. Your team can enter every event for free.',
    member: () => 'Fill in your own details to join. Your leader pays for the team and enters you into events.',
}

/** The left side of the page: what this form is for. */
export function describeForm(type, form, info) {
    const event = form.event
    const title = form.title || event?.name || 'Registration'
    return {
        kind: KIND[type],
        title,
        when: dateAndTime(event?.start_time) || festDates(info?.catalog?.days),
        where: event?.venue || 'IIT Patna',
        event: event?.name && event.name !== title ? event.name : '',
        seats: info ? seatsText(info.form, info.spots_left, type === 'leader') : '',
        description: form.description || '',
        text: INTRO[type](form),
    }
}

const PAID_LABEL = { group: 'Paid by group', leader: 'Pay later', member: 'Leader pays' }

const YOU_LEAD = {
    group: 'Each member fills in this form alone. Keep your Aadhaar card and college ID ready.',
    leader: 'Start with your own details. You add the other members after this.',
}

const EMAIL_HINT = {
    member: 'We send your login details here after your leader registers the team.',
}

const checkText = (type, form) => {
    if (type === 'group') return 'You are registered as soon as you submit.'
    if (type === 'leader') return 'You become the leader as soon as you submit.'
    if (type === 'member') return 'You join your contingent when you submit.'
    if (form.is_prepaid || !form.total_amount) return 'Make sure everything is right before you submit.'
    return `After this you log in and pay ${formatINR(form.total_amount)}.`
}

const SUBMIT = { group: 'Register me', event: 'Submit form', leader: 'Register as leader', member: 'Join the contingent' }

export const describeSteps = (type, form) => ({
    emailHint:
        type === 'leader' && form.leader_email_hint
            ? `This link is kept for ${form.leader_email_hint}. Use that email.`
            : EMAIL_HINT[type] || 'We send your login details here.',
    you: YOU_LEAD[type] || 'Keep your Aadhaar card and college ID ready for the next part.',
    pass: type === 'group' ? 'Your group has paid for this.' : 'Every member of a contingent gets both.',
    paid: PAID_LABEL[type],
    check: checkText(type, form),
    submit: SUBMIT[type],
})

/** The page after a form was sent. `result` is the answer of the server. */
export function describeDone(type, { form, email, result }) {
    if (type === 'group') {
        return {
            title: 'You are registered',
            text: `There is nothing to pay. We will soon email the details to ${email}.`,
            next: ['Open the email and log in.', 'We check your Aadhaar card and college ID.', 'Your pass with its QR code opens in your profile.'],
            action: 'Open my profile',
        }
    }
    if (type === 'member') {
        return {
            title: 'You joined the team',
            text: 'Your leader can see you in the list now.',
            next: [
                'Your leader registers the team and enters you into events.',
                `We email the details to ${email}.`,
                'Your pass opens in your profile after we check your ID.',
            ],
            action: 'See the events',
        }
    }

    const newAccount = type === 'leader' ? result.account_created : Boolean(result.data?.anwesha_id)
    const account = newAccount
        ? `We sent your login details to ${email}.`
        : `You already have an account with ${email}. Log in with that password.`
    const logIn = newAccount ? 'Log in and set your own password.' : 'Log in to your account.'
    if (type === 'leader') {
        return {
            title: 'You lead the team',
            text: account,
            next: [logIn, 'Share this same link with your members, or add them yourself.', 'Enter your team into events, then pay for everyone.'],
            action: 'Open the leader page',
        }
    }

    const fee = result.data?.is_prepaid ? 0 : Number(result.data?.amount_paid) || 0
    if (fee > 0) {
        return {
            title: 'One step left',
            text: `We saved your form. Pay the fee to confirm your place. ${account}`,
            next: [logIn, `Pay ${formatINR(fee)} from your profile.`, 'Your place is confirmed after the payment.'],
            action: `Log in and pay ${formatINR(fee)}`,
        }
    }
    return {
        title: result.data?.is_prepaid ? 'You are registered' : 'We have your form',
        text: account,
        next: [logIn, `Find ${form.event?.name || 'your event'} in your profile.`],
        action: 'Open my profile',
    }
}

const FULL = {
    group: 'All members of this group have registered. If someone is missing, write to us.',
    event: 'This link has no places left. Write to us if you need help.',
}

/** The page when nobody can fill in the form. */
export function describeShut(status, type, form) {
    if (status === 'missing') {
        return { title: 'We cannot find this form', text: 'The link may be incomplete. Open it again from the message we sent you, or write to us.' }
    }
    if (status === 'failed') {
        return { title: 'The form did not open', text: 'Check your internet connection and try again.' }
    }
    if (status === 'full') {
        return { title: 'Every place is taken', text: FULL[type] || 'Your contingent is full. If someone is missing, ask your leader to write to us.' }
    }
    return {
        title: 'This form is closed',
        text: `${form?.is_expired ? 'The last date for this link is over.' : 'This link is not taking registrations right now.'} If you still need a place, write to us and we will help.`,
    }
}
