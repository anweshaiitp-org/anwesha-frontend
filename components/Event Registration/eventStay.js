import { useCallback, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { festErrorMessage, formatINR } from '../../lib/fest'
import { payForOrder } from '../../lib/orderPayment'
import { useFestCatalog } from '../../lib/useFestCatalog'
import useFestMe, { heldEntitlement } from '../../lib/useFestMe'
import Modal from '../Fest/Modal'
import { Button } from '../Fest/ui'
import { RadioGroup, RadioGroupItem } from '../ui/radio-group'
import styles from './eventStay.module.css'

const PASS_TYPES = ['FEST_PASS', 'FEST']

/** Pays for an event registration that was just made, together with accommodation. True once the payment page is open. */
export async function payEventWithStay(eventId) {
    const result = await api.post('/fest/events/checkout', { event_id: eventId })
    const payment = result.ok ? await payForOrder(result.data.order.order_id) : null
    if (payment?.ok) return true
    toast.error(payment ? payment.message : festErrorMessage(result, 'Could not book accommodation. Please try again.'), { autoClose: 6000 })
    return false
}

/** The stay price per person while accommodation is live, otherwise null. */
export function useStayOffer() {
    const { stayOpen, stayStartingPrice } = useFestCatalog()
    return stayOpen && stayStartingPrice > 0 ? stayStartingPrice : null
}

/** For solo events: `ask` resolves to true (with accommodation), false (event only) or null (closed the question). */
export function useStayQuestion() {
    const price = useStayOffer()
    const { me } = useFestMe()
    const resolver = useRef(null)
    const [event, setEvent] = useState(null)
    const hasStay = Boolean(heldEntitlement(me?.entitlement?.accommodation))

    const ask = useCallback(
        (target) => {
            if (!price || hasStay || PASS_TYPES.includes(target.special_event_type)) return Promise.resolve(false)
            return new Promise((resolve) => {
                resolver.current = resolve
                setEvent(target)
            })
        },
        [price, hasStay]
    )

    const answer = (value) => {
        setEvent(null)
        resolver.current?.(value)
        resolver.current = null
    }

    const fee = Number(event?.registration_fee || 0)
    const modal = event && (
        <Modal
            open
            onClose={() => answer(null)}
            title="Do you want accommodation too?"
            description="A bed on the IIT Patna campus for all 3 days, with food. Beds are separate for men and women, so your profile must say Male or Female."
            footer={
                <>
                    <Button variant="secondary" onClick={() => answer(false)}>
                        No, only the event
                    </Button>
                    <Button onClick={() => answer(true)}>Yes, add accommodation</Button>
                </>
            }
        >
            <dl className={styles.bill}>
                <div>
                    <dt>{(event.name || 'Event').split('#')[0]}</dt>
                    <dd>{formatINR(fee)}</dd>
                </div>
                <div>
                    <dt>Accommodation and food, 1 person</dt>
                    <dd>{formatINR(price)}</dd>
                </div>
                <div>
                    <dt>Together</dt>
                    <dd>{formatINR(fee + price)}</dd>
                </div>
            </dl>
        </Modal>
    )
    return { ask, modal }
}

/** For team events: the question inside the registration form. */
export function TeamStayQuestion({ price, people, fee, value, onChange }) {
    const stay = price * people
    return (
        <fieldset className={styles.question}>
            <legend>Do you want accommodation for the whole team?</legend>
            <p>A bed on campus and food for all 3 days. Beds are separate for men and women, so every member’s profile must say Male or Female.</p>
            <RadioGroup name="team-stay" required value={value === true ? 'yes' : value === false ? 'no' : ''} onValueChange={(next) => onChange(next === 'yes')} aria-label="Accommodation for the whole team">
                <label>
                    <RadioGroupItem value="yes" />
                    <span>
                        Yes, for all {people} people
                        <small>
                            {formatINR(price)} × {people} = {formatINR(stay)}
                        </small>
                    </span>
                </label>
                <label>
                    <RadioGroupItem value="no" />
                    <span>No, only the event</span>
                </label>
            </RadioGroup>
            {value && (
                <p aria-live="polite">
                    Total with the event fee: <strong>{formatINR(stay + fee)}</strong>. A teammate who already has accommodation is not charged again.
                </p>
            )}
        </fieldset>
    )
}
