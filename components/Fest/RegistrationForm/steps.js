import Image from 'next/image'
import { GENDER_OPTIONS, bedGenderNoun, genderLabel, isBedGender } from '../../../lib/fest'
import { cx } from '../ui'
import { CONTACT_EMAIL, festDates } from './content'
import { FileField, GenderField, TextField } from './fields'
import { STEP_NAMES, isContingent } from './rules'
import styles from './RegistrationForm.module.css'

const BED_GENDERS = GENDER_OPTIONS.filter(({ value }) => isBedGender(value))

export function YouStep({ form, texts }) {
    const contingent = isContingent(form.type)
    return (
        <div className={styles.grid}>
            <TextField form={form} name="full_name" label="Full name" placeholder="As on your college ID" autoComplete="name" maxLength={100} wide />
            <TextField form={form} name="email_id" label="Email" type="email" placeholder="name@example.com" autoComplete="email" hint={texts.emailHint} />
            <TextField form={form} name="phone_number" label="Phone number" type="tel" placeholder="10-digit mobile number" autoComplete="tel" maxLength={18} />
            <TextField form={form} name="dob" label="Date of birth" placeholder="DD / MM / YYYY" inputMode="numeric" autoComplete="bday" maxLength={14} wide />
            <GenderField
                form={form}
                options={contingent ? BED_GENDERS : GENDER_OPTIONS}
                hint={contingent ? `Your bed is in the men’s or women’s hostel. If neither fits you, write to ${CONTACT_EMAIL}.` : undefined}
            />
        </div>
    )
}

export function CollegeStep({ form, collegeFromLink }) {
    return (
        <div className={styles.grid}>
            <TextField
                form={form}
                name="college_name"
                label="College name"
                placeholder="Your college or institute"
                autoComplete="organization"
                maxLength={150}
                hint={collegeFromLink ? 'Filled in from your link.' : undefined}
            />
            <TextField form={form} name="college_id_number" label="College ID or roll number" placeholder="As printed on the card" autoComplete="off" maxLength={50} />
            <TextField
                form={form}
                name="aadhar_number"
                label="Aadhaar number"
                placeholder="XXXX XXXX XXXX"
                inputMode="numeric"
                autoComplete="off"
                maxLength={14}
                wide
            />
            <FileField form={form} name="aadhar_file" label="Aadhaar card" />
            <FileField form={form} name="college_id_file" label="College ID card" />
        </div>
    )
}

const HomeIcon = () => (
    <svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 11l9-7 9 7M5.5 9.5V20h13V9.5" />
        <path d="M9 14.5l2 2 4-4" />
    </svg>
)

const noBedReason = (gender, catalog) => {
    if (!isBedGender(gender)) return `Beds are in the men’s and women’s hostels. Write to ${CONTACT_EMAIL} and we will arrange your stay.`
    if (catalog?.accommodation?.available?.[gender] <= 0) return `All beds for ${bedGenderNoun(gender)} are taken.`
    return ''
}

export function PassStep({ form, texts, catalog }) {
    const { values, errors, busy } = form
    const group = form.type === 'group'
    const reason = group ? noBedReason(values.gender, catalog) : ''
    return (
        <>
            <div className={styles.pass}>
                <span>
                    <b>3-day pass</b>
                    {festDates(catalog?.days) || 'Valid on all 3 days'}
                </span>
                <em>{texts.paid}</em>
            </div>
            {(!group || form.asksStay) && (
                <fieldset className={styles.stay} disabled={busy} aria-describedby={errors.stay || reason ? 'stay-note' : undefined}>
                    <legend>Accommodation on campus</legend>
                    <div className={cx(styles.choices, !group && styles.onlyOne)}>
                        <label className={styles.choice}>
                            <input
                                type="radio"
                                name="stay"
                                value="yes"
                                checked={!group || (values.stay === 'yes' && !reason)}
                                disabled={Boolean(reason)}
                                onChange={() => form.change('stay', 'yes')}
                            />
                            <span>
                                <i>
                                    <Image src="/home27/stay/layer-room.webp" alt="" width={123} height={116} />
                                </i>
                                <b>{group ? 'Yes, I need a bed' : 'A bed for all 3 days'}</b>
                                <small>{group ? 'All 3 days, in the campus hostels.' : 'Included for every contingent member.'}</small>
                            </span>
                        </label>
                        {group && (
                            <label className={styles.choice}>
                                <input type="radio" name="stay" value="no" checked={values.stay === 'no'} onChange={() => form.change('stay', 'no')} />
                                <span>
                                    <i className={styles.ownPlace}>
                                        <HomeIcon />
                                    </i>
                                    <b>No, I have a place</b>
                                    <small>You can still enter on all 3 days.</small>
                                </span>
                            </label>
                        )}
                    </div>
                    {(errors.stay || reason) && (
                        <p id="stay-note" className={errors.stay ? styles.error : styles.hint}>
                            {[errors.stay, reason].filter(Boolean).join(' ')}
                        </p>
                    )}
                </fieldset>
            )}
        </>
    )
}

export const stayText = (type, values) => (type === 'group' && values.stay !== 'yes' ? 'No accommodation' : 'Bed for all 3 days')

const linesOf = (step, form) => {
    const { values, type } = form
    if (step === 'you') {
        return [values.full_name, values.email_id, values.phone_number, `${values.dob.replace(/ /g, '')}, ${genderLabel(values.gender)}`]
    }
    if (step === 'college') {
        const files = [values.aadhar_file, values.college_id_file].filter(Boolean).map((file) => file.name)
        return [
            `${values.college_name}, ${values.college_id_number}`,
            values.aadhar_number && `Aadhaar XXXX XXXX ${values.aadhar_number.slice(-4)}`,
            files.join(', '),
        ].filter(Boolean)
    }
    return ['3-day pass', stayText(type, values)]
}

export function CheckStep({ form, steps, onChange }) {
    return (
        <dl className={styles.summary}>
            {steps.slice(0, -1).map((step, index) => (
                <div key={step}>
                    <dt>{step === 'you' ? 'About you' : STEP_NAMES[step]}</dt>
                    <dd>
                        {linesOf(step, form).map((line) => (
                            <span key={line}>{line}</span>
                        ))}
                    </dd>
                    <dd className={styles.changeCell}>
                        <button type="button" className={styles.link} disabled={form.busy} onClick={() => onChange(index)} aria-label={`Change ${STEP_NAMES[step]}`}>
                            Change
                        </button>
                    </dd>
                </div>
            ))}
        </dl>
    )
}
