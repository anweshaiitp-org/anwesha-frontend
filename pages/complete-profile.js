import { useContext, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { captureReferral } from '../lib/referral'
import { toast } from 'react-toastify'
import { BadgeCheck, Camera, CheckCircle2, Lock, UserCheck } from 'lucide-react'
import { AuthContext } from '../components/authContext'
import details from '../components/prof_staff_details'
import { API_HOST, api, safeInternalPath } from '../lib/api'
import { normalizeGender } from '../lib/fest'
import {
    Alert,
    Badge,
    Button,
    Eyebrow,
    Field,
    Input,
    LoadingBlock,
    PageShell,
    Panel,
    Select,
} from '../components/Fest/ui'

const mapBackendUserTypeToSelect = (user) => {
    const type = String(user?.user_type || '').toUpperCase()
    const college = String(user?.college_name || user?.collage_name || '').trim()
    if (type === 'STUDENT' && college.toLowerCase() === 'iit patna') return 'iitp_student'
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
            (entry) => String(entry.webmail || '').toLowerCase() === String(user.email_id || '').toLowerCase()
        )
        const initialCollege = user.college_name || user.collage_name || (isProf ? 'IIT Patna' : '')
        const initialUserType = isProf ? 'faculty' : mapBackendUserTypeToSelect(user)

        setFullName(user.full_name || '')
        setPhoneNumber(user.phone_number || '')
        setUserType(initialUserType)
        setCollegeName(initialUserType === 'iitp_student' ? 'IIT Patna' : initialCollege)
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
    }, [router, router.isReady, auth.isAuth, auth.onboardingRequired, user, done, callback])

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
            const authHeaders = auth?.getAuthHeaders ? auth.getAuthHeaders() : {}
            const urlRes = await fetch(
                `${API_HOST}/users/profile/upload-url?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}`,
                {
                    method: 'GET',
                    headers: { ...authHeaders },
                }
            )
            const urlData = await urlRes.json().catch(() => ({}))
            if (!urlRes.ok || !urlData.success) {
                throw new Error(urlData.message || 'Failed to get photo upload URL')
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
            next.user_type = 'Online IITP students should select the standard "Student" type.'
        }

        const resolvedCollege = userType === 'iitp_student' ? 'IIT Patna' : collegeName.trim()
        if (!resolvedCollege) {
            next.college_name = 'Enter your college or institution name.'
        }

        if (!/^[0-9]{10}$/.test(phoneNumber.trim())) {
            next.phone_number = 'Enter a valid 10-digit mobile number.'
        }

        if (!['MALE', 'FEMALE', 'OTHER'].includes(gender)) {
            next.gender = 'Select your gender.'
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dob.trim()) || dob.trim() > todayIso()) {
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
            college_name: userType === 'iitp_student' ? 'IIT Patna' : collegeName.trim(),
            gender,
            dob: dob.trim(),
            referral_code: referralCode.trim() || undefined,
            profile_photo: s3PhotoKey || undefined,
        }

        const result = await api.post('/auth/google/complete-profile', payload)
        setSubmitting(false)

        if (!result.ok || !result.data?.token) {
            setFormError(result.message || 'Could not save your details. Please try again.')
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

    const ready = router.isReady && auth.isAuth && user && (auth.onboardingRequired || done)

    return (
        <>
            <Head>
                <title>Confirm Your Details | Anwesha 2027</title>
                <meta name="robots" content="noindex" />
            </Head>
            <PageShell width="max-w-2xl">
                {!ready ? (
                    <LoadingBlock label="Loading your Google account details…" />
                ) : (
                    <Panel className="sm:p-8">
                        <div className="mb-6 text-center">
                            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[rgba(212,175,78,0.12)] text-[#e7c165]">
                                <UserCheck size={22} aria-hidden="true" />
                            </span>
                            <Eyebrow>Complete Registration</Eyebrow>
                            <h1 className="mt-3 text-2xl font-bold">Confirm &amp; complete your details</h1>
                            <p className="mt-2 text-sm text-[#c3b5cd]">
                                Review what Google provided (you can edit any field below except your verified email) and fill in the remaining details to continue.
                            </p>
                        </div>

                        <div className="mb-6 flex flex-col items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:justify-between">
                            <div className="flex items-center gap-4">
                                <img
                                    src={photoPreviewUrl || '/home/mascott.png'}
                                    alt={`${fullName || 'Profile'} preview`}
                                    className="h-16 w-16 rounded-full border border-[rgba(212,175,78,0.4)] object-cover"
                                />
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-[#f3ecf7]">Profile Photo</span>
                                        {s3PhotoKey ? (
                                            <Badge tone="success">Uploaded to AWS S3</Badge>
                                        ) : googlePrefilledFields.google_picture ? (
                                            <Badge tone="info">From Google</Badge>
                                        ) : (
                                            <Badge tone="muted">Optional</Badge>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-[#9c8aa8]">
                                        {s3PhotoKey
                                            ? 'Your uploaded S3 photo will be used on your Anwesha profile.'
                                            : googlePrefilledFields.google_picture
                                                ? 'Using your Google photo by default, or upload a custom photo.'
                                                : 'Optionally upload a profile photo now or later from your profile.'}
                                    </p>
                                </div>
                            </div>
                            <div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handlePhotoUpload}
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    loading={uploadingPhoto}
                                    loadingLabel="Uploading…"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <Camera size={15} aria-hidden="true" />
                                    {s3PhotoKey ? 'Change Photo' : 'Upload Photo'}
                                </Button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} noValidate className="space-y-5">
                            {formError && <Alert tone="danger">{formError}</Alert>}

                            <Field
                                id="google-email"
                                label={
                                    <span className="inline-flex items-center gap-2">
                                        Email ID
                                        <Badge tone="success">
                                            <BadgeCheck size={12} aria-hidden="true" />
                                            Verified by Google
                                        </Badge>
                                    </span>
                                }
                                hint="Email is tied to your Google Sign-In and cannot be edited."
                            >
                                <div className="relative">
                                    <Input
                                        id="google-email"
                                        type="email"
                                        value={user.email_id || ''}
                                        readOnly
                                        disabled
                                        className="pr-10 opacity-80"
                                    />
                                    <Lock
                                        size={16}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9c8aa8]"
                                    />
                                </div>
                            </Field>

                            <Field
                                id="full-name"
                                label={
                                    <span className="inline-flex items-center gap-2">
                                        Full Name
                                        {googlePrefilledFields.full_name && (
                                            <Badge tone="gold">
                                                <CheckCircle2 size={12} aria-hidden="true" />
                                                Pre-filled (editable)
                                            </Badge>
                                        )}
                                    </span>
                                }
                                required
                                error={errors.full_name}
                            >
                                <Input
                                    id="full-name"
                                    type="text"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Enter your full name"
                                    invalid={Boolean(errors.full_name)}
                                    disabled={submitting}
                                />
                            </Field>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field id="user-type" label="User Type" required error={errors.user_type}>
                                    <Select
                                        id="user-type"
                                        value={userType}
                                        onChange={(e) => handleUserTypeChange(e.target.value)}
                                        invalid={Boolean(errors.user_type)}
                                        disabled={submitting}
                                    >
                                        <option value="">Select user type</option>
                                        <option value="iitp_student">IITP Student</option>
                                        <option value="student">Student</option>
                                        <option value="non-student">Non-Student</option>
                                        <option value="alumni">Alumni</option>
                                        <option value="faculty">Faculty</option>
                                    </Select>
                                </Field>

                                <Field id="phone-number" label="Mobile Number" required error={errors.phone_number}>
                                    <Input
                                        id="phone-number"
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                        placeholder="10-digit mobile number"
                                        invalid={Boolean(errors.phone_number)}
                                        disabled={submitting}
                                    />
                                </Field>
                            </div>

                            <Field id="college-name" label="College / Institution" required error={errors.college_name}>
                                <Input
                                    id="college-name"
                                    type="text"
                                    value={userType === 'iitp_student' ? 'IIT Patna' : collegeName}
                                    onChange={(e) => setCollegeName(e.target.value)}
                                    readOnly={userType === 'iitp_student'}
                                    placeholder="Enter your college or institution name"
                                    invalid={Boolean(errors.college_name)}
                                    disabled={submitting}
                                />
                            </Field>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field id="gender" label="Gender" required error={errors.gender}>
                                    <Select
                                        id="gender"
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                        invalid={Boolean(errors.gender)}
                                        disabled={submitting}
                                    >
                                        <option value="">Select gender</option>
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                        <option value="OTHER">Other</option>
                                    </Select>
                                </Field>

                                <Field id="dob" label="Date of Birth" required error={errors.dob}>
                                    <Input
                                        id="dob"
                                        type="date"
                                        max={todayIso()}
                                        value={dob}
                                        onChange={(e) => setDob(e.target.value)}
                                        invalid={Boolean(errors.dob)}
                                        disabled={submitting}
                                    />
                                </Field>
                            </div>

                            {!user.referredBy && (
                                <Field id="referral-code" label="Referral Code (Optional)" hint="Enter a Campus Ambassador referral code if you have one.">
                                    <Input
                                        id="referral-code"
                                        type="text"
                                        value={referralCode}
                                        onChange={(e) => setReferralCode(e.target.value)}
                                        placeholder="Enter CA referral code"
                                        disabled={submitting}
                                    />
                                </Field>
                            )}

                            <Button type="submit" size="lg" className="w-full" loading={submitting} loadingLabel="Saving details…">
                                Confirm &amp; Continue
                            </Button>
                        </form>

                        <p className="mt-6 text-center text-sm text-[#9c8aa8]">
                            Wrong Google account?{' '}
                            <button type="button" onClick={handleLogout} className="font-semibold text-[#e7c165] underline-offset-2 hover:underline">
                                Log out
                            </button>
                        </p>
                    </Panel>
                )}
            </PageShell>
        </>
    )
}
