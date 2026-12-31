import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { toast } from 'react-toastify'
import { api, uploadToSignedUrl } from '../../lib/api'
import {
    GENDER_OPTIONS,
    formatDate,
    genderLabel,
    istDateKey,
    normalizeGender,
} from '../../lib/fest'
import { isValidPhone } from '../../lib/workshops'
import { cleanPhone, normalizeDob } from '../../lib/person'
import { Card, festStyles } from '../FestPage'
import styles from './ProfilePage.module.css'

const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const PHOTO_LIMIT = 5 * 1024 * 1024
const LONGEST = 300

export const collegeOf = (user) =>
    user?.college_name || user?.collage_name || ''

const initialsOf = (name) =>
    String(name || '')
        .split(/\s+/)
        .filter(Boolean)
        .filter((_, i, all) => i === 0 || i === all.length - 1)
        .map((word) => Array.from(word)[0].toUpperCase())
        .join('') || 'A'

const valuesOf = (user) => ({
    full_name: user.full_name || '',
    phone_number: user.phone_number || '',
    dob: normalizeDob(user.dob),
    gender: normalizeGender(user.gender) || '',
    college_name: collegeOf(user),
})

const problemsIn = (values) => {
    const problems = {}
    if (values.full_name.trim().length < 2)
        problems.full_name = 'Enter your full name.'
    if (!isValidPhone(values.phone_number))
        problems.phone_number = 'Enter a phone number with 10 to 15 digits.'
    if (!values.dob) problems.dob = 'Enter your date of birth.'
    else if (values.dob > istDateKey())
        problems.dob = 'This date is in the future.'
    if (!values.gender) problems.gender = 'Choose one.'
    if (!values.college_name.trim())
        problems.college_name = 'Enter your college.'
    return problems
}

function Photo({ user, locked, onSaved }) {
    const [busy, setBusy] = useState(false)
    const [broken, setBroken] = useState('')
    const inputRef = useRef(null)
    const url = user.profile_photo_url
    const shown = url && url !== broken

    const upload = async (event) => {
        const file = event.target.files[0]
        event.target.value = ''
        if (!file || busy) return
        if (!PHOTO_TYPES.includes(file.type)) {
            toast.error('Use a PNG, JPG or WebP picture.')
            return
        }
        if (file.size > PHOTO_LIMIT) {
            toast.error('Use a picture smaller than 5 MB.')
            return
        }
        setBusy(true)
        const link = await api.get('/users/profile/upload-url', {
            query: { fileName: file.name, contentType: file.type },
        })
        const sent =
            link.ok &&
            (await uploadToSignedUrl(link.data.uploadUrl, file, file.type))
        const saved =
            sent &&
            (await api.put('/users/profile', {
                profile_photo: link.data.fileKey,
            }))
        if (saved?.ok) {
            await onSaved()
            toast.success('Photo saved.')
        } else
            toast.error(
                saved?.message ||
                    link.message ||
                    'Could not save the photo. Please try again.'
            )
        setBusy(false)
    }

    return (
        <div>
            <div className={styles.face}>
                {shown ? (
                    // A signed link that changes every time, so next/image cannot help here
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={url}
                        alt="Your photo"
                        width={132}
                        height={132}
                        loading="lazy"
                        decoding="async"
                        onError={() => setBroken(url)}
                    />
                ) : (
                    <span aria-hidden="true">{initialsOf(user.full_name)}</span>
                )}
            </div>
            {!locked && (
                <>
                    <button
                        type="button"
                        className={festStyles.link}
                        disabled={busy}
                        onClick={() => inputRef.current.click()}
                    >
                        {busy
                            ? 'Saving…'
                            : shown
                            ? 'Change photo'
                            : 'Add a photo'}
                    </button>
                    <input
                        ref={inputRef}
                        type="file"
                        accept={PHOTO_TYPES.join(',')}
                        onChange={upload}
                        hidden
                    />
                </>
            )}
        </div>
    )
}

function Field({ name, label, wide, problem, children }) {
    return (
        <div className={`${styles.field} ${wide ? styles.wideField : ''}`}>
            <label htmlFor={`profile-${name}`}>{label}</label>
            {children({
                id: `profile-${name}`,
                name,
                'aria-invalid': problem ? true : undefined,
                'aria-describedby': problem
                    ? `profile-${name}-problem`
                    : undefined,
            })}
            {problem && <p id={`profile-${name}-problem`}>{problem}</p>}
        </div>
    )
}

function EditForm({ user, focusOn, onDone, onSaved }) {
    const [values, setValues] = useState(() => valuesOf(user))
    const [problems, setProblems] = useState({})
    const [saving, setSaving] = useState(false)
    const formRef = useRef(null)
    // A second press can come before the next render
    const savingRef = useRef(false)

    useEffect(() => {
        const field =
            formRef.current.elements[focusOn] ||
            formRef.current.elements.full_name
        field.focus({ preventScroll: true })
        field.scrollIntoView({ block: 'center' })
    }, [focusOn])

    const set = ({ target }) => {
        setValues((current) => ({ ...current, [target.name]: target.value }))
        setProblems((current) => ({ ...current, [target.name]: undefined }))
    }

    const save = async (event) => {
        event.preventDefault()
        if (savingRef.current) return
        const found = problemsIn(values)
        setProblems(found)
        const [first] = Object.keys(found)
        if (first) {
            formRef.current.elements[first].focus()
            return
        }
        const before = valuesOf(user)
        const tidy = Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key, value.trim()])
        )
        tidy.phone_number = cleanPhone(tidy.phone_number)
        const changed = Object.fromEntries(
            Object.entries(tidy).filter(([key, value]) => value !== before[key])
        )
        if (Object.keys(changed).length === 0) {
            onDone()
            return
        }
        savingRef.current = true
        setSaving(true)
        const result = await api.put('/users/profile', changed)
        if (result.ok) {
            await onSaved()
            toast.success('Details saved.')
            onDone()
            return
        }
        savingRef.current = false
        setSaving(false)
        toast.error(result.message)
    }

    const text = (name, label, extra) => (
        <Field
            name={name}
            label={label}
            wide={name === 'full_name'}
            problem={problems[name]}
        >
            {(props) => (
                <input
                    type="text"
                    maxLength={LONGEST}
                    {...props}
                    {...extra}
                    value={values[name]}
                    onChange={set}
                />
            )}
        </Field>
    )

    return (
        <form ref={formRef} onSubmit={save} noValidate>
            <div className={styles.grid}>
                {text('full_name', 'Full name', { autoComplete: 'name' })}
                {text('phone_number', 'Phone number', {
                    type: 'tel',
                    autoComplete: 'tel',
                })}
                {text('dob', 'Date of birth', {
                    type: 'date',
                    autoComplete: 'bday',
                    max: istDateKey(),
                })}
                <Field name="gender" label="Gender" problem={problems.gender}>
                    {(props) => (
                        <select {...props} value={values.gender} onChange={set}>
                            <option value="" disabled>
                                Choose
                            </option>
                            {GENDER_OPTIONS.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>
                {text('college_name', 'College', {
                    autoComplete: 'organization',
                })}
            </div>
            <p className={styles.note}>
                Your email {user.email_id} cannot be changed.
            </p>
            <div className={styles.acts}>
                <button
                    type="submit"
                    className={`${festStyles.button} ${styles.save}`}
                    disabled={saving}
                >
                    {saving ? 'Saving…' : 'Save details'}
                </button>
                <button
                    type="button"
                    className={festStyles.link}
                    disabled={saving}
                    onClick={onDone}
                >
                    Cancel
                </button>
            </div>
        </form>
    )
}

export default function Details({
    user,
    locked,
    idText,
    edit,
    onEdit,
    onSaved,
    onLogout,
}) {
    const shown = [
        ['Email', user.email_id],
        ['Phone number', user.phone_number],
        ['Date of birth', formatDate(normalizeDob(user.dob))],
        ['Gender', user.gender && genderLabel(user.gender)],
        ['College', collegeOf(user)],
        ...(idText ? [['Aadhaar and college ID', idText]] : []),
    ]
    const editing = edit !== null && !locked

    return (
        <Card accent="#ffa31a" id="details" className={styles.anchor}>
            <h2 className={styles.small}>Your details</h2>
            <div className={styles.me}>
                <Photo user={user} locked={locked} onSaved={onSaved} />
                {editing ? (
                    <EditForm
                        user={user}
                        focusOn={edit}
                        onDone={() => onEdit(null)}
                        onSaved={onSaved}
                    />
                ) : (
                    <div>
                        <dl className={festStyles.details}>
                            {shown.map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{value || 'Not given'}</dd>
                                </div>
                            ))}
                        </dl>
                        {locked && (
                            <p className={styles.note}>
                                Your details are locked because we have checked
                                your ID. To correct something, write to
                                anwesha@iitp.ac.in.
                            </p>
                        )}
                        <div className={styles.acts}>
                            {!locked && (
                                <button
                                    type="button"
                                    className={festStyles.button}
                                    onClick={() => onEdit('')}
                                >
                                    Edit details
                                </button>
                            )}
                            <Link
                                className={festStyles.link}
                                href={
                                    user.has_password === false
                                        ? '/set-password?callbackUrl=/profile'
                                        : '/change-password'
                                }
                            >
                                {user.has_password === false
                                    ? 'Add a password'
                                    : 'Change password'}
                            </Link>
                            <button
                                type="button"
                                className={festStyles.link}
                                onClick={onLogout}
                            >
                                Log out
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Card>
    )
}
