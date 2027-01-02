import Select from '../../ui/select'
import styles from './AuthShell.module.css'

export default function AuthSelect({ id, label, error, children, ...selectProps }) {
    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            <div className={`${styles.inputWrap} ${styles.selectWrap}`}>
                <Select
                    arrow={false}
                    id={id}
                    className={`${styles.input} ${
                        error ? styles.inputError : ''
                    }`}
                    aria-invalid={Boolean(error) || undefined}
                    {...selectProps}
                >
                    {children}
                </Select>
            </div>
            {error && (
                <span className={`${styles.hint} ${styles.hintError}`}>
                    {error}
                </span>
            )}
        </div>
    )
}
