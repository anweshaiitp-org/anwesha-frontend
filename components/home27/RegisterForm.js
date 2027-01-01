import React, { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import styles from './RegisterForm.module.css'
import { createPhoenixScene } from './phoenixScene'
import { isGmail, PERSONAL_EMAIL_MESSAGE } from '../../lib/personalEmail'
import DatePicker from '../ui/date-picker'
import Select from '../ui/select'
import GoogleSignInButton from '../UserRegister-Login/GoogleSignInButton'

const USER_TYPES = [
    { value: 'student', label: 'Student' },
    { value: 'iitp_student', label: 'IITP Student' },
    { value: 'non-student', label: 'Non-Student' },
    { value: 'alumni', label: 'Alumni' },
    { value: 'faculty', label: 'Faculty' },
]

const GENDERS = [
    { value: 'MALE', label: 'Male' },
    { value: 'FEMALE', label: 'Female' },
    { value: 'OTHER', label: 'Other' },
]

const GoogleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
        />
        <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
        />
        <path
            fill="#FBBC05"
            d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09Z"
        />
        <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
        />
    </svg>
)

export default function RegisterForm({
    onSubmit,
    loading = false,
    initialReferralCode = '',
}) {
    const canvasRef = useRef(null)
    const glowRef = useRef(null)
    const sceneRef = useRef(null)
    const prevCompletedRef = useRef(0)

    const [name, setName] = useState('')
    const [userType, setUserType] = useState('student')
    const [college, setCollege] = useState('')
    const [email, setEmail] = useState('')
    const [emailError, setEmailError] = useState(false)
    const emailRef = useRef(null)
    const [phone, setPhone] = useState('')
    const [dob, setDob] = useState('')
    const [gender, setGender] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [referralCode, setReferralCode] = useState(initialReferralCode)
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    useEffect(() => {
        if (initialReferralCode) {
            setReferralCode((prev) => prev || initialReferralCode)
        }
    }, [initialReferralCode])

    // Completion flags for the 9 required fields
    const filled = useMemo(
        () => ({
            name: name.trim().length > 0,
            userType: Boolean(userType),
            college: college.trim().length > 0,
            email: isGmail(email),
            phone: phone.trim().length > 0,
            dob: Boolean(dob),
            gender: Boolean(gender),
            password: password.length > 0,
            confirmPassword: confirmPassword.length > 0 && confirmPassword === password,
            referralCode: referralCode.trim().length > 0,
        }),
        [name, userType, college, email, phone, dob, gender, password, confirmPassword, referralCode]
    )

    const completedCount = useMemo(() => {
        return [
            filled.name,
            filled.userType,
            filled.college,
            filled.email,
            filled.phone,
            filled.dob,
            filled.gender,
            filled.password,
            filled.confirmPassword,
        ].filter(Boolean).length
    }, [filled])

    const progress = completedCount / 9

    // Mount WebGL2 instanced origami phoenix background
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return undefined
        let scene = null
        try {
            scene = createPhoenixScene(canvas, glowRef.current, { centerInCanvas: true })
        } catch (err) {
            console.error('[RegisterForm] Phoenix WebGL2 init error:', err)
        }
        sceneRef.current = scene
        if (scene) {
            scene.setProgress(progress)
        }
        return () => {
            scene?.destroy()
            sceneRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Update phoenix wings, brightness & fire ring-of-light when progress advances
    useEffect(() => {
        const scene = sceneRef.current
        if (scene) {
            scene.setProgress(progress)
            if (completedCount > prevCompletedRef.current) {
                scene.pulse()
            }
        }
        prevCompletedRef.current = completedCount
    }, [progress, completedCount])

    const handlePointerMove = (e) => {
        sceneRef.current?.setPointer(e.clientX, e.clientY)
    }

    const handlePointerLeave = () => {
        sceneRef.current?.clearPointer()
    }

    const handleFormSubmit = (e) => {
        e.preventDefault()
        if (!isGmail(email)) {
            setEmailError(true)
            emailRef.current?.focus()
            return
        }
        if (onSubmit) {
            onSubmit({
                name: name.trim(),
                userType,
                college: college.trim(),
                email: email.trim(),
                phone: phone.trim(),
                dob,
                gender,
                password,
                confirmPassword,
                referralCode: referralCode.trim(),
            })
        }
    }

    const fieldClass = (isFilled, isWide = false) =>
        [styles.field, isWide ? styles.wide : '', isFilled ? styles.filled : '']
            .filter(Boolean)
            .join(' ')

    return (
        <main
            className={styles.page}
            style={{ '--p': progress.toFixed(3) }}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            {/* Left panel: stays put while the form scrolls, as on the login page */}
            <div className={styles.artPanel}>
                <div className={styles.scene} aria-hidden="true">
                    <div ref={glowRef} className={styles.glow} />
                    <canvas ref={canvasRef} className={styles.birds} />
                </div>
                <h1 className={styles.headline}>Create your account</h1>
            </div>

            <div className={styles.formPanel}>
                <form className={styles.sheet} onSubmit={handleFormSubmit} noValidate>
                    {/* 1. Continue with Google + divider */}
                    <div className={styles.quick}>
                        <GoogleSignInButton
                            text="signup_with"
                            disabled={loading}
                            faceClassName={styles.google}
                        >
                            <GoogleIcon />
                            <span aria-hidden="true">Continue with Google</span>
                        </GoogleSignInButton>
                        <p className={styles.or}>or fill in your details</p>
                    </div>

                    {/* 2. Name (full width) */}
                    <div className={fieldClass(filled.name, true)}>
                        <label htmlFor="reg-name">Name</label>
                        <input
                            id="reg-name"
                            name="name"
                            type="text"
                            placeholder="Enter your name"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    {/* 3. User type */}
                    <div className={fieldClass(filled.userType)}>
                        <label htmlFor="reg-user-type">User type</label>
                        <span className={styles.select}>
                            <Select
                                arrow={false}
                                id="reg-user-type"
                                name="userType"
                                value={userType}
                                onChange={(e) => {
                                    const next = e.target.value
                                    setUserType(next)
                                    if (next === 'iitp_student') {
                                        setCollege('IIT Patna')
                                    } else if (college === 'IIT Patna') {
                                        setCollege('')
                                    }
                                }}
                                required
                            >
                                {USER_TYPES.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>
                        </span>
                    </div>

                    {/* 4. College */}
                    <div className={fieldClass(filled.college)}>
                        <label htmlFor="reg-college">College</label>
                        <input
                            id="reg-college"
                            name="college"
                            type="text"
                            placeholder="Enter your college name"
                            autoComplete="organization"
                            value={college}
                            onChange={(e) => setCollege(e.target.value)}
                            required
                        />
                    </div>

                    {/* 5. Email ID (full width + red note) */}
                    <div className={fieldClass(filled.email, true)}>
                        <label htmlFor="reg-email">Email ID</label>
                        <input
                            ref={emailRef}
                            id="reg-email"
                            name="email"
                            type="email"
                            placeholder="Eg: name@gmail.com"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value)
                                if (isGmail(e.target.value)) setEmailError(false)
                            }}
                            onBlur={() => setEmailError(email.trim() !== '' && !isGmail(email))}
                            aria-invalid={emailError}
                            aria-describedby="reg-email-note"
                            required
                        />
                        <p id="reg-email-note" className={emailError ? styles.note : styles.hint} aria-live="polite">
                            {emailError ? PERSONAL_EMAIL_MESSAGE : 'Use your personal @gmail.com address.'}
                        </p>
                    </div>

                    {/* 6. Phone number */}
                    <div className={fieldClass(filled.phone)}>
                        <label htmlFor="reg-phone">Phone number</label>
                        <input
                            id="reg-phone"
                            name="phone"
                            type="tel"
                            placeholder="Enter your phone number"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                        />
                    </div>

                    {/* 7. Date of birth */}
                    <div className={fieldClass(filled.dob)}>
                        <label htmlFor="reg-dob">Date of birth</label>
                        <DatePicker
                            id="reg-dob"
                            name="dob"
                            value={dob}
                            onChange={(e) => setDob(e.target.value)}
                            required
                        />
                    </div>

                    {/* 8. Gender (full width segmented radios) */}
                    <div className={fieldClass(false, true)}>
                        <fieldset className={styles.gender}>
                            <legend>Gender</legend>
                            {GENDERS.map((g) => (
                                <label key={g.value}>
                                    <input
                                        type="radio"
                                        name="gender"
                                        value={g.value}
                                        checked={gender === g.value}
                                        onChange={(e) => setGender(e.target.value)}
                                        required
                                    />
                                    <span>{g.label}</span>
                                </label>
                            ))}
                        </fieldset>
                    </div>

                    {/* 9. Password */}
                    <div className={fieldClass(filled.password)}>
                        <label htmlFor="reg-password">Password</label>
                        <span className={styles.password}>
                            <input
                                id="reg-password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password"
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showPassword}
                            >
                                {showPassword ? (
                                    <EyeOff size={20} strokeWidth={2} aria-hidden="true" />
                                ) : (
                                    <Eye size={20} strokeWidth={2} aria-hidden="true" />
                                )}
                            </button>
                        </span>
                    </div>

                    {/* 10. Confirm password */}
                    <div className={fieldClass(filled.confirmPassword)}>
                        <label htmlFor="reg-confirm-password">Confirm password</label>
                        <span className={styles.password}>
                            <input
                                id="reg-confirm-password"
                                name="confirmPassword"
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder="Confirm your password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((v) => !v)}
                                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                aria-pressed={showConfirmPassword}
                            >
                                {showConfirmPassword ? (
                                    <EyeOff size={20} strokeWidth={2} aria-hidden="true" />
                                ) : (
                                    <Eye size={20} strokeWidth={2} aria-hidden="true" />
                                )}
                            </button>
                        </span>
                    </div>

                    {/* 11. Referral code (optional, full width) */}
                    <div className={fieldClass(filled.referralCode, true)}>
                        <label htmlFor="reg-referral">Referral code (optional)</label>
                        <input
                            id="reg-referral"
                            name="referralCode"
                            type="text"
                            placeholder="Enter CA referral code"
                            value={referralCode}
                            onChange={(e) => setReferralCode(e.target.value)}
                        />
                    </div>

                    {/* 12. Submit & login link */}
                    <button type="submit" className={styles.submit} disabled={loading}>
                        {loading ? 'Registering…' : 'Register'}
                    </button>

                    <p className={styles.login}>
                        Already have an account? <Link href="/userLogin">Log in</Link>
                    </p>
                </form>
            </div>
        </main>
    )
}
