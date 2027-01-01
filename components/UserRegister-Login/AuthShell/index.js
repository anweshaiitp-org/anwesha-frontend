import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Eye,
    EyeOff,
    Info,
} from 'lucide-react'
import { createPhoenixScene } from '../../home27/phoenixScene'
import { ButtonLoader } from '../../Loader'
import styles from './AuthShell.module.css'

const ALERT_META = {
    success: { className: styles.alertSuccess, Icon: CheckCircle2 },
    error: { className: styles.alertError, Icon: AlertCircle },
    warning: { className: styles.alertWarning, Icon: AlertTriangle },
    info: { className: styles.alertInfo, Icon: Info },
}

export function AuthLayout({
    eyebrow = '',
    title,
    subtitle,
    progress = 0,
    wide = false,
    hideCardHeader = false,
    cardTitle = title,
    cardSubtitle = subtitle,
    leftExtra = null,
    topLink = null,
    children,
}) {
    const reduceMotion = useReducedMotion()
    const canvasRef = useRef(null)
    const glowRef = useRef(null)
    const sceneRef = useRef(null)
    const prevProgressRef = useRef(progress)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return undefined
        let scene = null
        try {
            scene = createPhoenixScene(canvas, glowRef.current, {
                centerInCanvas: true,
            })
        } catch (err) {
            console.error('[AuthLayout] Phoenix WebGL2 init error:', err)
        }
        sceneRef.current = scene
        if (scene) scene.setProgress(progress)
        return () => {
            scene?.destroy()
            sceneRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        const scene = sceneRef.current
        if (scene) {
            scene.setProgress(progress)
            if (progress > prevProgressRef.current) scene.pulse()
        }
        prevProgressRef.current = progress
    }, [progress])

    return (
        <main className={styles.page}>
            <div className={styles.brandCol}>
                <div className={styles.scene} aria-hidden="true">
                    <div ref={glowRef} className={styles.glow} />
                    <canvas ref={canvasRef} className={styles.birds} />
                </div>
                <div className={styles.brandCopy}>
                    {eyebrow && (
                        <span className={styles.eyebrow}>{eyebrow}</span>
                    )}
                    <h1 id="auth-page-title" className={styles.heroTitle}>
                        {title}
                    </h1>
                    {subtitle && (
                        <p className={styles.heroSubtitle}>{subtitle}</p>
                    )}
                    {leftExtra}
                </div>
            </div>

            <motion.section
                className={`${styles.card} ${wide ? styles.cardTop : ''}`}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                aria-labelledby="auth-page-title"
            >
                <div className={wide ? styles.cardInnerWide : styles.cardInner}>
                    {topLink && <div className={styles.topLink}>{topLink}</div>}
                    {!hideCardHeader && (
                        <header className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>{cardTitle}</h2>
                            {cardSubtitle && (
                                <p className={styles.cardSubtitle}>
                                    {cardSubtitle}
                                </p>
                            )}
                        </header>
                    )}
                    {children}
                </div>
            </motion.section>
        </main>
    )
}

export function AuthAlert({ variant = 'info', title, children }) {
    const meta = ALERT_META[variant] || ALERT_META.info
    const { Icon } = meta
    return (
        <div
            className={`${styles.alert} ${meta.className}`}
            role={
                variant === 'error' || variant === 'warning'
                    ? 'alert'
                    : 'status'
            }
            aria-live="polite"
        >
            <Icon size={18} className={styles.alertIcon} aria-hidden="true" />
            <div>
                {title && <strong>{title} </strong>}
                <span>{children}</span>
            </div>
        </div>
    )
}

export function AuthField({
    id,
    label,
    icon: Icon,
    error,
    hint,
    hintTone = 'default',
    className = '',
    ...inputProps
}) {
    const hintClass = [
        styles.hint,
        hintTone === 'error' ? styles.hintError : '',
        hintTone === 'ok' ? styles.hintOk : '',
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            <div className={styles.inputWrap}>
                {Icon && (
                    <span className={styles.inputIcon} aria-hidden="true">
                        <Icon size={17} />
                    </span>
                )}
                <input
                    id={id}
                    className={[
                        styles.input,
                        Icon ? styles.inputWithIcon : '',
                        error ? styles.inputError : '',
                        className,
                    ]
                        .filter(Boolean)
                        .join(' ')}
                    aria-invalid={Boolean(error) || undefined}
                    {...inputProps}
                />
            </div>
            {error && (
                <span className={`${styles.hint} ${styles.hintError}`}>
                    {error}
                </span>
            )}
            {!error && hint && <span className={hintClass}>{hint}</span>}
        </div>
    )
}

export function AuthSelect({ id, label, error, children, ...selectProps }) {
    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            <div className={`${styles.inputWrap} ${styles.selectWrap}`}>
                <select
                    id={id}
                    className={`${styles.input} ${
                        error ? styles.inputError : ''
                    }`}
                    aria-invalid={Boolean(error) || undefined}
                    {...selectProps}
                >
                    {children}
                </select>
            </div>
            {error && (
                <span className={`${styles.hint} ${styles.hintError}`}>
                    {error}
                </span>
            )}
        </div>
    )
}

export function AuthPasswordField({
    id,
    label,
    icon: Icon,
    error,
    hint,
    hintTone = 'default',
    ...inputProps
}) {
    const [visible, setVisible] = useState(false)
    const hintClass = [
        styles.hint,
        hintTone === 'error' ? styles.hintError : '',
        hintTone === 'ok' ? styles.hintOk : '',
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <div className={styles.field}>
            <label htmlFor={id} className={styles.label}>
                {label}
            </label>
            <div className={styles.inputWrap}>
                {Icon && (
                    <span className={styles.inputIcon} aria-hidden="true">
                        <Icon size={17} />
                    </span>
                )}
                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    className={[
                        styles.input,
                        Icon ? styles.inputWithIcon : '',
                        styles.inputWithToggle,
                        error ? styles.inputError : '',
                    ]
                        .filter(Boolean)
                        .join(' ')}
                    aria-invalid={Boolean(error) || undefined}
                    {...inputProps}
                />
                <button
                    type="button"
                    className={styles.toggleBtn}
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={visible ? `Hide ${label}` : `Show ${label}`}
                    aria-pressed={visible}
                    disabled={inputProps.disabled}
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>
            {error && (
                <span className={`${styles.hint} ${styles.hintError}`}>
                    {error}
                </span>
            )}
            {!error && hint && <span className={hintClass}>{hint}</span>}
        </div>
    )
}

export function AuthButton({
    children,
    loading = false,
    loadingLabel = 'Please wait…',
    variant = 'primary',
    href,
    type = 'submit',
    ...props
}) {
    const classes = `${styles.button} ${
        variant === 'secondary' ? styles.buttonSecondary : styles.buttonPrimary
    }`

    if (href) {
        return (
            <Link href={href} className={classes} {...props}>
                {children}
            </Link>
        )
    }

    return (
        <button
            type={type}
            className={classes}
            disabled={loading || props.disabled}
            {...props}
        >
            <ButtonLoader loading={loading} label={loadingLabel}>
                {children}
            </ButtonLoader>
        </button>
    )
}

export function AuthStatusSpinner({ label }) {
    return (
        <div className={styles.statusCenter} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            <p className={styles.cardSubtitle}>{label}</p>
        </div>
    )
}

export function AuthBackToLogin({
    href = '/userLogin',
    label = 'Back to Login',
}) {
    return (
        <Link href={href} className={styles.backLink}>
            <ArrowLeft size={15} aria-hidden="true" />
            {label}
        </Link>
    )
}

export { styles as authShellStyles }
