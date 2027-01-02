import { useContext, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { captureReferral } from '../lib/referral'
import { toast } from 'react-toastify'
import { Camera, Lock } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import details from '../components/prof_staff_details'
import { API_HOST, api, safeInternalPath } from '../lib/api'
import { normalizeGender } from '../lib/fest'
import {
    AuthAlert,
    AuthBackToLogin,
    AuthButton,
    AuthField,
    AuthLayout,
    AuthStatusSpinner,
    authShellStyles as shell,
} from '../components/UserRegister-Login/AuthShell'
import AuthSelect from '../components/UserRegister-Login/AuthShell/AuthSelect'
import DatePicker from '../components/ui/date-picker'
import styles from '../styles/account-forms.module.css'

const mapBackendUserTypeToSelect = (user) => {
    const type = String(user?.user_type || '').toUpperCase()
    const college = String(
        user?.college_name || user?.collage_name || ''
    ).trim()
    if (type === 'STUDENT' && college.toLowerCase() === 'iit patna')
        return 'iitp_student'
    if (type === 'STUDENT') return 'student'
    if (type === 'NON_STUDENT' || type === 'NON-STUDENT') return 'non-student'
    if (type === 'ALUMNI') return 'alumni'
    if (type === 'FACULTY') return 'faculty'
    return ''
}

const todayIso = () => new Date().toISOString().split('T')[0]

export default function CompleteProfilePage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const callback = safeInternalPath(router.query.callbackUrl, '/profile')
    const user = auth?.state?.user || null

    const initializedRef = useRef(false)
    const fileInputRef = useRef(null)

    const [fullName, setFullName] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [userType, setUserType] = useState('')
    const [collegeName, setCollegeName] = useState('')
    const [gender, setGender] = useState('')
    const [dob, setDob] = useState('')
    const [referralCode, setReferralCode] = useState('')
    useEffect(() => {
        if (!router.isReady) return
        const code = captureReferral(router.query)
        if (code) setReferralCode((current) => current || code)
    }, [router.isReady, router.query])
    const [s3PhotoKey, setS3PhotoKey] = useState('')
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
    const [uploadingPhoto, setUploadingPhoto] = useState(false)

    const [googlePrefilledFields, setGooglePrefilledFields] = useState({
        full_name: false,
        google_picture: false,
    })
    const [errors, setErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [done, setDone] = useState(false)

    useEffect(() => {
        if (!user || initializedRef.current) return
        initializedRef.current = true

        const isProf = details.some(
            (entry) =>
                String(entry.webmail || '').toLowerCase() ===
                String(user.email_id || '').toLowerCase()
        )
        const initialCollege =
            user.college_name ||
            user.collage_name ||
            (isProf ? 'IIT Patna' : '')
        const initialUserType = isProf
            ? 'faculty'
            : mapBackendUserTypeToSelect(user)

        setFullName(user.full_name || '')
        setPhoneNumber(user.phone_number || '')
        setUserType(initialUserType)
        setCollegeName(
            initialUserType === 'iitp_student' ? 'IIT Patna' : initialCollege
        )
        setGender(normalizeGender(user.gender))
        setDob(user.dob || '')
        setS3PhotoKey(user.profile_photo || '')
        setPhotoPreviewUrl(user.profile_photo_url || user.google_picture || '')
        setGooglePrefilledFields({
            full_name: Boolean(user.full_name && user.full_name.trim()),
            google_picture: Boolean(user.google_picture),
        })
    }, [user])

    useEffect(() => {
        if (!router.isReady || !auth.isAuth || done) return
        if (user && !auth.onboardingRequired) {
            router.replace(callback)
        }
    }, [
        router,
        router.isReady,
        auth.isAuth,
        auth.onboardingRequired,
        user,
        done,
        callback,
    ])

    const handleUserTypeChange = (nextType) => {
        setUserType(nextType)
        if (nextType === 'iitp_student') {
            setCollegeName('IIT Patna')
        } else if (collegeName === 'IIT Patna') {
            setCollegeName('')
        }
    }

    const handlePhotoUpload = async (event) => {
        const file = event.target.files?.[0]
        if (!file) return

        setUploadingPhoto(true)
        try {
            const authHeaders = auth?.getAuthHeaders
                ? auth.getAuthHeaders()
                : {}
            const urlRes = await fetch(
                `${API_HOST}/users/profile/upload-url?fileName=${encodeURIComponent(
                    file.name
                )}&contentType=${encodeURIComponent(file.type)}`,
                {
                    method: 'GET',
                    headers: { ...authHeaders },
                }
            )
            const urlData = await urlRes.json().catch(() => ({}))
            if (!urlRes.ok || !urlData.success) {
                throw new Error(
                    urlData.message || 'Failed to get photo upload URL'
                )
            }

            const s3Res = await fetch(urlData.uploadUrl, {
                method: 'PUT',
                body: file,
                headers: { 'Content-Type': file.type },
            })
            if (!s3Res.ok) {
                throw new Error('Failed to upload photo to storage')
            }

            setS3PhotoKey(urlData.fileKey)
            setPhotoPreviewUrl(URL.createObjectURL(file))
            toast.success('Profile photo uploaded!')
        } catch (err) {
            toast.error(err.message || 'Could not upload profile photo')
        } finally {
            setUploadingPhoto(false)
        }
    }

    const validate = () => {
        const next = {}
        const email = String(user?.email_id || '').toLowerCase()

        if (fullName.trim().length < 2) {
            next.full_name = 'Enter your full name (at least 2 characters).'
        }
        if (!userType) {
            next.user_type = 'Select your user type.'
        } else if (userType === 'iitp_student' && email.match(/\dres\d/)) {
            next.user_type =
                'Online IITP students should select the standard "Student" type.'
        }

        const resolvedCollege =
            userType === 'iitp_student' ? 'IIT Patna' : collegeName.trim()
        if (!resolvedCollege) {
            next.college_name = 'Enter your college or institution name.'
        }

        if (!/^[0-9]{10}$/.test(phoneNumber.trim())) {
            next.phone_number = 'Enter a valid 10-digit mobile number.'
        }

        if (!['MALE', 'FEMALE', 'OTHER'].includes(gender)) {
            next.gender = 'Select your gender.'
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(dob.trim()) ||
            dob.trim() > todayIso()
        ) {
            next.dob = 'Enter a valid date of birth.'
        }

        setErrors(next)
        return Object.keys(next).length === 0
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setFormError('')
        if (!validate()) return

        setSubmitting(true)
        const payload = {
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim(),
            user_type: userType,
            college_name:
                userType === 'iitp_student' ? 'IIT Patna' : collegeName.trim(),
            gender,
            dob: dob.trim(),
            referral_code: referralCode.trim() || undefined,
            profile_photo: s3PhotoKey || undefined,
        }

        const result = await api.post('/auth/google/complete-profile', payload)
        setSubmitting(false)

        if (!result.ok || !result.data?.token) {
            setFormError(
                result.message ||
                    'Could not save your details. Please try again.'
            )
            return
        }

        setDone(true)
        auth.setSession(result.data.token, result.data.user)
        toast.success('Profile details confirmed. Welcome to Anwesha!')
        router.replace(callback)
    }

    const handleLogout = () => {
        auth.logout()
        router.push('/userLogin')
    }

    const filled = [
        fullName.trim().length > 1,
        userType,
        userType === 'iitp_student' || collegeName.trim(),
        phoneNumber.length === 10,
        gender,
        dob,
    ]
    const progress = filled.filter(Boolean).length / filled.length
    const ready =
        router.isReady &&
        auth.isAuth &&
        user &&
        (auth.onboardingRequired || done)

    return (
        <>
            <Head>
                <title>Confirm Your Details | Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <AuthLayout
                title="Almost there"
                subtitle="Check what Google told us, fill in the rest, and you are in."
                cardTitle="Confirm your details"
                cardSubtitle="You can change everything except your verified email."
                progress={progress}
                topLink={<AuthBackToLogin href="/" label="Back to home" />}
                wide
            >
                {!ready ? (
                    <AuthStatusSpinner label="Loading your Google account details…" />
                ) : (
                    <>
                        {formError && (
                            <AuthAlert variant="error">{formError}</AuthAlert>
                        )}
                        <form
                            onSubmit={handleSubmit}
                            noValidate
                            className={shell.form}
                        >
                            <div className={styles.photo}>
                                <img
                                    src={photoPreviewUrl || '/home/mascott.png'}
                                    alt={`${fullName || 'Profile'} preview`}
                                    referrerPolicy="no-referrer"
                                />
                                <div>
                                    <b>Profile photo</b>
                                    <p className={shell.note}>
                                        {s3PhotoKey
                                            ? 'Your uploaded photo will be on your profile.'
                                            : googlePrefilledFields.google_picture
                                            ? 'Your Google photo, unless you upload another.'
                                            : 'Optional. You can also add one later.'}
                                    </p>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handlePhotoUpload}
                                />
                                <button
                                    type="button"
                                    className={styles.smallButton}
                                    disabled={uploadingPhoto}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                >
                                    <Camera size={17} aria-hidden="true" />
                                    {uploadingPhoto
                                        ? 'Uploading…'
                                        : s3PhotoKey
                                        ? 'Change'
                                        : 'Upload'}
                                </button>
                            </div>

                            <AuthField
                                id="google-email"
                                type="email"
                                label="Email ID"
                                icon={Lock}
                                value={user.email_id || ''}
                                readOnly
                                hint="Verified by Google"
                                hintTone="ok"
                            />

                            <AuthField
                                id="full-name"
                                type="text"
                                label="Full name"
                                autoComplete="name"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Enter your full name"
                                error={errors.full_name}
                                hint={
                                    googlePrefilledFields.full_name
                                        ? 'Filled in from Google. Change it if it is wrong.'
                                        : null
                                }
                                disabled={submitting}
                                required
                            />

                            <div className={shell.pair}>
                                <AuthSelect
                                    id="user-type"
                                    label="User type"
                                    value={userType}
                                    onChange={(e) =>
                                        handleUserTypeChange(e.target.value)
                                    }
                                    error={errors.user_type}
                                    disabled={submitting}
                                    required
                                >
                                    <option value="">Select user type</option>
                                    <option value="iitp_student">
                                        IITP Student
                                    </option>
                                    <option value="student">Student</option>
                                    <option value="non-student">
                                        Non-Student
                                    </option>
                                    <option value="alumni">Alumni</option>
                                    <option value="faculty">Faculty</option>
                                </AuthSelect>
                                <AuthField
                                    id="phone-number"
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="tel-national"
                                    maxLength={10}
                                    label="Mobile number"
                                    value={phoneNumber}
                                    onChange={(e) =>
                                        setPhoneNumber(
                                            e.target.value
                                                .replace(/\D/g, '')
                                                .slice(0, 10)
                                        )
                                    }
                                    placeholder="10-digit mobile number"
                                    error={errors.phone_number}
                                    disabled={submitting}
                                    required
                                />
                            </div>

                            <AuthField
                                id="college-name"
                                type="text"
                                label="College or institution"
                                value={
                                    userType === 'iitp_student'
                                        ? 'IIT Patna'
                                        : collegeName
                                }
                                onChange={(e) => setCollegeName(e.target.value)}
                                readOnly={userType === 'iitp_student'}
                                placeholder="Enter your college or institution name"
                                error={errors.college_name}
                                disabled={submitting}
                                required
                            />

                            <div className={shell.pair}>
                                <AuthSelect
                                    id="gender"
                                    label="Gender"
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                    error={errors.gender}
                                    disabled={submitting}
                                    required
                                >
                                    <option value="">Select gender</option>
                                    <option value="MALE">Male</option>
                                    <option value="FEMALE">Female</option>
                                    <option value="OTHER">Other</option>
                                </AuthSelect>
                                <AuthField
                                    as={DatePicker}
                                    id="dob"
                                    max={todayIso()}
                                    label="Date of birth"
                                    value={dob}
                                    onChange={(e) => setDob(e.target.value)}
                                    error={errors.dob}
                                    disabled={submitting}
                                    required
                                />
                            </div>

                            {!user.referredBy && (
                                <AuthField
                                    id="referral-code"
                                    type="text"
                                    label="Referral code (optional)"
                                    value={referralCode}
                                    onChange={(e) =>
                                        setReferralCode(e.target.value)
                                    }
                                    placeholder="Enter CA referral code"
                                    disabled={submitting}
                                />
                            )}

                            <AuthButton
                                loading={submitting}
                                loadingLabel="Saving"
                            >
                                Confirm and continue
                            </AuthButton>
                        </form>
                        <div className={shell.footerLinks}>
                            <span>
                                Wrong Google account?{' '}
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className={shell.linkButton}
                                >
                                    Log out
                                </button>
                            </span>
                        </div>
                    </>
                )}
            </AuthLayout>
        </>
    )
}
