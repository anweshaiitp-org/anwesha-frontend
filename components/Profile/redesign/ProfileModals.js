import { memo, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, Upload } from 'lucide-react'
import DatePicker from '../../ui/date-picker'
import Form from '../../ui/form'
import Select from '../../ui/select'
import styles from '../../../styles/profile-redesign.module.css'
import {
    GENDER_OPTIONS,
    PASS_COPY,
    bedGenderNoun,
    describeDays,
    formatINR,
    genderLabel,
    normalizeGender,
    passName,
} from '../../../lib/fest'
import ReviewNotice from '../../ExternalPayment/ReviewNotice'
import Modal from '../../Fest/Modal'
import { AvatarArtwork } from './ProfileArtwork'

/**
 * The shared Modal unmounts at once, so hold it open for one short closing animation.
 * `tone` picks the popup's colour and artwork in the stylesheet.
 */
export function DialogTransition({ open, tone, children }) {
    const [closing, setClosing] = useState(false)
    const wasOpen = useRef(open)

    useEffect(() => {
        if (wasOpen.current === open) return undefined
        wasOpen.current = open
        if (open || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setClosing(false)
            return undefined
        }
        setClosing(true)
        const timer = setTimeout(() => setClosing(false), 180)
        return () => clearTimeout(timer)
    }, [open])

    return (
        <div className={`${styles.popup} ${!open && closing ? styles.dialogClosing : ''}`} data-tone={tone}>
            {children(open || closing)}
        </div>
    )
}

function Dialog({ open, tone, ...props }) {
    return (
        <DialogTransition open={open} tone={tone}>
            {(shown) => <Modal {...props} open={shown} />}
        </DialogTransition>
    )
}

/** While every popup is closed there is nothing to draw again. */
export const ProfileModals = memo(function ProfileModals({
    activeModal,
    onClose,
    profDetails,
    idVerified,
    onUploadPhoto,
    uploadingPhoto,
    onSaveProfile,
    profileSaving,
    onChangePassword,
    fest,
    checkout,
    onConfirmLogout,
}) {
    const [form, setForm] = useState({
        full_name: '',
        phone_number: '',
        collage_name: '',
        dob: '',
        gender: '',
    })

    const details = useRef(profDetails)
    details.current = profDetails
    // Only on opening: a refresh in the background must not undo what somebody is typing
    useEffect(() => {
        const profile = details.current
        if (activeModal === 'edit-profile' && profile) {
            setForm({
                full_name: profile.full_name || '',
                phone_number: profile.phone_number || '',
                collage_name: profile.collage_name || profile.college_name || '',
                dob: profile.dob || '',
                gender: normalizeGender(profile.gender),
            })
        }
    }, [activeModal])

    const [currentPw, setCurrentPw] = useState('')
    const [newPw, setNewPw] = useState('')
    const [confirmPw, setConfirmPw] = useState('')
    const [showPw, setShowPw] = useState(false)
    const [pwError, setPwError] = useState('')
    const [pwSaving, setPwSaving] = useState(false)

    const handleProfileSubmit = async (e) => {
        e.preventDefault()
        if (idVerified) return
        if (!form.full_name.trim()) return
        const ok = await onSaveProfile(form)
        if (ok) onClose()
    }

    const handlePasswordSubmit = async (e) => {
        e.preventDefault()
        if (!currentPw || !newPw || !confirmPw) {
            setPwError('Please fill in all password fields.')
            return
        }
        if (newPw.length < 8) {
            setPwError('New password must be at least 8 characters long.')
            return
        }
        if (newPw !== confirmPw) {
            setPwError('New password and confirm password do not match.')
            return
        }
        if (currentPw === newPw) {
            setPwError('New password must be different from current password.')
            return
        }

        setPwError('')
        setPwSaving(true)
        try {
            const err = await onChangePassword(currentPw, newPw)
            if (err) {
                setPwError(err)
                return
            }
            setCurrentPw('')
            setNewPw('')
            setConfirmPw('')
            onClose()
        } finally {
            setPwSaving(false)
        }
    }

    const handleAvatarFile = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        await onUploadPhoto(file)
        e.target.value = ''
    }

    const pwStrength =
        newPw.length === 0
            ? 0
            : (newPw.length >= 8 ? 1 : 0) +
              (/[A-Z]/.test(newPw) ? 1 : 0) +
              (/\d/.test(newPw) ? 1 : 0) +
              (/[^A-Za-z0-9]/.test(newPw) ? 1 : 0)

    const strengthLabel = pwStrength <= 1 ? 'Weak' : pwStrength <= 2 ? 'Fair' : pwStrength === 3 ? 'Good' : 'Strong'

    return (
        <>
            <Dialog
                open={activeModal === 'edit-profile'}
                tone="edit"
                onClose={onClose}
                title={idVerified ? 'Your details are locked' : 'Edit details'}
                description={idVerified ? undefined : 'These details appear on your Anwesha record and pass.'}
            >
                {idVerified ? (
                    <>
                        <p>
                            Your college ID card is already verified, so personal details cannot be altered online.
                            Contact the registration desk if something needs correction.
                        </p>
                        <div className={styles.dialogFoot}>
                            <button type="button" className={styles.btnPrimary} onClick={onClose}>
                                Close
                            </button>
                        </div>
                    </>
                ) : (
                    <Form onSubmit={handleProfileSubmit}>
                        <div className={styles.formGrid}>
                            <div className={styles.wideOnPhone}>
                                <label className={styles.label} htmlFor="prof-name">
                                    Full name
                                </label>
                                <input
                                    id="prof-name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={form.full_name}
                                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                                    className={styles.input}
                                />
                            </div>
                            <div className={styles.wideOnPhone}>
                                <label className={styles.label} htmlFor="prof-institute">
                                    Institute / organisation
                                </label>
                                <input
                                    id="prof-institute"
                                    type="text"
                                    required
                                    value={form.collage_name}
                                    onChange={(e) => setForm({ ...form, collage_name: e.target.value })}
                                    className={styles.input}
                                />
                            </div>
                            <div className={styles.full}>
                                <label className={styles.label} htmlFor="prof-email">
                                    Email address (can’t be changed)
                                </label>
                                <input
                                    id="prof-email"
                                    type="email"
                                    readOnly
                                    value={profDetails?.email_id || ''}
                                    className={styles.input}
                                />
                            </div>
                            <div className={styles.full}>
                                <label className={styles.label} htmlFor="prof-mobile">
                                    Mobile number
                                </label>
                                <input
                                    id="prof-mobile"
                                    type="tel"
                                    required
                                    autoComplete="tel"
                                    inputMode="numeric"
                                    // A number saved earlier in another format stays valid until it is edited.
                                    pattern={form.phone_number === profDetails?.phone_number ? undefined : '[0-9]{10}'}
                                    data-message="Enter a 10-digit mobile number."
                                    value={form.phone_number}
                                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                                    className={styles.input}
                                />
                            </div>
                            <div>
                                <label className={styles.label} htmlFor="prof-gender">
                                    Gender
                                </label>
                                <Select
                                    id="prof-gender"
                                    required
                                    value={form.gender}
                                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                    className={styles.input}
                                >
                                    <option value="">Select gender</option>
                                    {GENDER_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                            <div>
                                <label className={styles.label} htmlFor="prof-dob">
                                    Date of birth
                                </label>
                                <DatePicker
                                    id="prof-dob"
                                    required
                                    value={form.dob}
                                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                                    className={styles.input}
                                />
                            </div>
                        </div>
                        <div className={styles.dialogFoot}>
                            <button type="button" className={styles.btnQuiet} onClick={onClose}>
                                Cancel
                            </button>
                            <button type="submit" className={styles.btnPrimary} disabled={profileSaving}>
                                {profileSaving ? 'Saving…' : 'Save changes'}
                            </button>
                        </div>
                    </Form>
                )}
            </Dialog>

            <Dialog
                open={activeModal === 'change-password'}
                tone="password"
                onClose={onClose}
                title="Change password"
                description="Use at least 8 characters, with letters and digits."
                size="sm"
            >
                <Form onSubmit={handlePasswordSubmit}>
                    <div className={styles.stack}>
                        <div>
                            <div className={styles.labelRow}>
                                <label className={styles.label} htmlFor="pw-current">
                                    Current password
                                </label>
                                <Link href="/forgot-password" onClick={onClose}>
                                    Forgot password?
                                </Link>
                            </div>
                            <div className={styles.inputWrap}>
                                <input
                                    id="pw-current"
                                    type={showPw ? 'text' : 'password'}
                                    value={currentPw}
                                    onChange={(e) => setCurrentPw(e.target.value)}
                                    className={styles.input}
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className={styles.reveal}
                                    onClick={() => setShowPw((v) => !v)}
                                    aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                                >
                                    {showPw ? (
                                        <EyeOff size={19} aria-hidden="true" />
                                    ) : (
                                        <Eye size={19} aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className={styles.label} htmlFor="pw-new">
                                New password
                            </label>
                            <input
                                id="pw-new"
                                type={showPw ? 'text' : 'password'}
                                value={newPw}
                                onChange={(e) => setNewPw(e.target.value)}
                                className={styles.input}
                                autoComplete="new-password"
                            />
                            {newPw.length > 0 && (
                                <div className={styles.meter} data-level={pwStrength}>
                                    {[1, 2, 3, 4].map((level) => (
                                        <i key={level} className={level <= pwStrength ? styles.meterOn : undefined} />
                                    ))}
                                    <span className={styles.small}>{strengthLabel}</span>
                                </div>
                            )}
                        </div>
                        <div>
                            <label className={styles.label} htmlFor="pw-confirm">
                                Confirm new password
                            </label>
                            <input
                                id="pw-confirm"
                                type={showPw ? 'text' : 'password'}
                                value={confirmPw}
                                onChange={(e) => setConfirmPw(e.target.value)}
                                className={styles.input}
                                autoComplete="new-password"
                            />
                        </div>
                        {pwError && (
                            <p role="alert" className={styles.error}>
                                {pwError}
                            </p>
                        )}
                    </div>
                    <div className={styles.dialogFoot}>
                        <button type="button" className={styles.btnQuiet} onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className={styles.btnPrimary} disabled={pwSaving}>
                            {pwSaving ? 'Updating…' : 'Update password'}
                        </button>
                    </div>
                </Form>
            </Dialog>

            <Dialog tone="photo" open={activeModal === 'avatar'} onClose={onClose} title="Profile photo" size="sm">
                <div className="flex items-center gap-5">
                    <div className={styles.photoPrint}>
                        <AvatarArtwork customUrl={profDetails?.profile_photo_url || null} size={96} />
                    </div>
                    {idVerified ? (
                        <p>Photo uploads are locked once your ID card is verified.</p>
                    ) : (
                        <div>
                            <label
                                className={`${styles.btnPrimary} focus-within:ring-2 focus-within:ring-offset-2 ${
                                    uploadingPhoto ? 'pointer-events-none opacity-60' : ''
                                }`}
                            >
                                <Upload size={17} aria-hidden="true" />
                                {uploadingPhoto ? 'Uploading…' : 'Upload photo'}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarFile}
                                    disabled={uploadingPhoto}
                                    className="sr-only"
                                />
                            </label>
                            <p className={`${styles.small} mt-2`}>JPG, PNG or WebP. Shown on your Anwesha profile.</p>
                        </div>
                    )}
                </div>
                <div className={styles.dialogFoot}>
                    <button type="button" className={styles.btn} onClick={onClose}>
                        Close
                    </button>
                </div>
            </Dialog>

            <Dialog
                open={activeModal === 'pass-booking'}
                tone="pass"
                onClose={onClose}
                title={checkout?.heldPass ? 'Add campus stay' : 'Get a fest pass'}
                description="Official Anwesha 2027 passes and campus stay."
                size="lg"
            >
                <div className={styles.stack}>
                    {checkout?.liveOpenOrder?.payment_review_id ? (
                        <ReviewNotice paymentId={checkout.liveOpenOrder.payment_review_id}>
                            We received your payment details for order {checkout.liveOpenOrder.order_id}. The Anwesha
                            team is verifying them now.
                        </ReviewNotice>
                    ) : checkout?.liveOpenOrder ? (
                        <div className={styles.notice}>
                            <div>
                                Unfinished checkout <strong>{checkout.liveOpenOrder.order_id}</strong> is held for you.
                            </div>
                            <div className={styles.actions}>
                                <button
                                    type="button"
                                    className={styles.btnInk}
                                    disabled={Boolean(checkout.payingId)}
                                    onClick={() => checkout.payOpenOrder(checkout.liveOpenOrder)}
                                >
                                    {checkout.payingId ? 'Opening…' : 'Complete payment'}
                                </button>
                                <button
                                    type="button"
                                    className={styles.btn}
                                    disabled={Boolean(checkout.cancellingId)}
                                    onClick={() => checkout.cancelOpenOrder(checkout.liveOpenOrder)}
                                >
                                    {checkout.cancellingId ? 'Cancelling…' : 'Cancel hold'}
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {checkout?.heldPass ? (
                        <div className={`${styles.notice} ${styles.noticeGood}`}>
                            <div>
                                <strong>You have a {passName(checkout.heldPass.tier, checkout.heldPass.label)}</strong>
                                <p>Valid for {describeDays(checkout.heldPass.valid_days)}</p>
                            </div>
                        </div>
                    ) : (checkout?.passes || []).length === 0 ? (
                        <p>
                            {fest?.loading
                                ? 'Loading passes…'
                                : 'Passes are not on sale online right now. Please check back soon.'}
                        </p>
                    ) : (
                        checkout.passes.map((pass) => {
                            const active = checkout.tier === pass.tier
                            const copy = PASS_COPY[pass.tier] || {}
                            return (
                                <button
                                    key={pass.tier}
                                    type="button"
                                    aria-pressed={active}
                                    className={styles.option}
                                    onClick={() => checkout.setTier(pass.tier)}
                                >
                                    <span>
                                        <strong>{passName(pass.tier, pass.label || copy.name)}</strong>
                                        <span className="block">{copy.blurb || describeDays(pass.valid_days)}</span>
                                        {(describeDays(pass.valid_days) || copy.summary) && (
                                            <span className={`${styles.small} block`}>
                                                Valid {describeDays(pass.valid_days) || copy.summary}
                                            </span>
                                        )}
                                    </span>
                                    <span className={styles.price}>{formatINR(pass.price)}</span>
                                </button>
                            )
                        })
                    )}

                    {/* While accommodation is on sale, the server sells it together with the pass */}
                    {checkout?.selectedStay && (
                        <div className={`${styles.notice} ${styles.noticeNeutral}`}>
                            <div>
                                <strong>
                                    {checkout.selectedPass ? 'Includes a bed on campus' : 'A bed on campus'} for all 3 days
                                </strong>
                                <p className={styles.small}>
                                    {checkout.genderMissing
                                        ? 'Beds are separate for men and women. Set your gender to Male or Female in Edit details first.'
                                        : `${genderLabel(checkout.bedGender)} block, ${Number(
                                              checkout.selectedStay.available?.[checkout.bedGender] || 0
                                          )} ${bedGenderNoun(checkout.bedGender)}’s beds left.`}
                                </p>
                            </div>
                            {/* A package has one price for both, already shown as the total */}
                            {!(checkout.selectedPass && checkout.pack) && (
                                <span className={`${styles.price} whitespace-nowrap`}>+{formatINR(checkout.selectedStay.price)}</span>
                            )}
                        </div>
                    )}

                    {checkout?.error?.message && (
                        <div role="alert" className={`${styles.notice} ${styles.noticeBad}`}>
                            <div>{checkout.error.message}</div>
                        </div>
                    )}
                </div>

                <div className={styles.dialogFoot}>
                    <div className={styles.pushLeft}>
                        <p className={styles.small}>Total payable</p>
                        <p className={styles.price}>{formatINR(checkout?.total || 0)}</p>
                    </div>
                    <Link href="/anweshapass#passes" onClick={onClose} className={styles.btnQuiet}>
                        Compare passes
                    </Link>
                    <button
                        type="button"
                        className={styles.btnPrimary}
                        disabled={Boolean(checkout?.checkoutDisabled || checkout?.submitting)}
                        onClick={() => checkout?.handleCheckout()}
                    >
                        {checkout?.submitting ? 'Starting checkout…' : 'Proceed to checkout'}
                    </button>
                </div>
            </Dialog>

            <Dialog tone="logout" open={activeModal === 'logout'} onClose={onClose} title="Log out?" size="sm">
                <p>You will need to sign back in to view your pass, QR code, and event registrations.</p>
                <div className={styles.dialogFoot}>
                    <button type="button" className={styles.btnQuiet} onClick={onClose}>
                        Stay signed in
                    </button>
                    <button
                        type="button"
                        className={styles.btnPrimary}
                        onClick={() => {
                            onClose()
                            onConfirmLogout()
                        }}
                    >
                        Log out
                    </button>
                </div>
            </Dialog>
        </>
    )
}, (before, after) => !before.activeModal && !after.activeModal)
