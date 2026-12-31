import { Contact, FileText } from 'lucide-react'
import { cx } from '../ui'
import useDocumentCheck from '../useDocumentCheck'
import { fileProblem, fileRule } from './rules'
import styles from './RegistrationForm.module.css'

const stateOf = (error, filled) => (error ? styles.bad : filled ? styles.ok : '')

const Notes = ({ id, error, hint }) => {
    if (error) return <p id={`${id}-note`} className={styles.error}>{error}</p>
    return hint ? <p id={`${id}-note`} className={styles.hint}>{hint}</p> : null
}

/** `form` holds the values and errors of the whole form, see useRegistration. */
export function TextField({ form, name, label, hint, wide, type = 'text', ...input }) {
    const error = form.errors[name]
    const value = form.values[name]
    return (
        <div className={cx(styles.field, wide && styles.wide, stateOf(error, value && !form.problems[name]))}>
            <label htmlFor={name}>
                {label}
            </label>
            <input
                {...input}
                id={name}
                name={name}
                type={type}
                value={value}
                disabled={form.busy}
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error || hint ? `${name}-note` : undefined}
                onChange={(event) => form.change(name, event.target.value)}
            />
            <Notes id={name} error={error} hint={hint} />
        </div>
    )
}

export function FileField({ form, name, label }) {
    const rule = fileRule(name, form.type)
    const document = useDocumentCheck()
    const error = document.error || form.errors[name]
    const file = form.values[name]
    const Icon = name === 'aadhar_file' ? FileText : Contact

    const choose = async (event) => {
        const [chosen] = event.target.files
        // Lets someone choose the same file again after a mistake
        event.target.value = ''
        if (!chosen) return
        document.reset()
        const problem = fileProblem(chosen, rule)
        form.change(name, null, problem)
        // Locked and damaged files are refused here, before anything is uploaded
        if (!problem && (await document.check(chosen))) form.change(name, chosen)
    }

    return (
        <div className={cx(styles.field, stateOf(error, file))}>
            <label htmlFor={name}>
                {label}
            </label>
            <div className={styles.drop}>
                <Icon size={34} strokeWidth={1.7} aria-hidden="true" />
                <span>
                    <b aria-live="polite">{document.checking ? 'Checking document…' : file ? file.name : 'Drop it here or browse'}</b>
                    <small>{rule.note}</small>
                </span>
                <input
                    id={name}
                    name={name}
                    type="file"
                    accept={rule.accept}
                    disabled={form.busy}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${name}-note` : undefined}
                    onChange={choose}
                />
            </div>
            <Notes id={name} error={error} />
        </div>
    )
}

export function GenderField({ form, options, hint }) {
    const error = form.errors.gender
    return (
        <fieldset className={cx(styles.field, styles.wide)} disabled={form.busy} aria-describedby={error || hint ? 'gender-note' : undefined}>
            <legend>Gender</legend>
            <div className={cx(styles.pick, options.length === 2 && styles.pickTwo)}>
                {options.map(({ value, label }) => (
                    <label key={value}>
                        <input type="radio" name="gender" value={value} checked={form.values.gender === value} onChange={() => form.change('gender', value)} />
                        <span>{label}</span>
                    </label>
                ))}
            </div>
            <Notes id="gender" error={error} hint={hint} />
        </fieldset>
    )
}
