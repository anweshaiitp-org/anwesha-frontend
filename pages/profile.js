import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { Check } from 'lucide-react'
import { toast } from 'react-toastify'
import styles from '../styles/profile-redesign.module.css'
import { AuthContext } from '../components/authContext'
import Loader from '../components/Loader'
import IdSubmissionCard from '../components/Profile/IdSubmissionCard'
import useIdSubmission from '../components/Profile/useIdSubmission'
import MyAccommodation from '../components/Accommodation/MyAccommodation'
import ReviewNotice from '../components/ExternalPayment/ReviewNotice'
import useProfileCheckout from '../components/Profile/redesign/useProfileCheckout'
import { useCatalogAutoRefresh, useFestCatalog } from '../lib/useFestCatalog'
import useFestMe from '../lib/useFestMe'
import { useMyWorkshops } from '../lib/useWorkshops'
import { startPayment } from '../lib/atomPay'
import { isUnderReview } from '../lib/externalPayment'
import { ENTITLEMENT_STATUS, FORM_TYPE_LABEL, formatINR, passName, stayName } from '../lib/fest'
import {
    REGISTRATION_STATUS,
    isRegistrationActive,
    joinTitles,
    modeLabel,
    orderWorkshopTitles,
    safeExternalUrl,
    safePosterUrl,
    workshopDates,
} from '../lib/workshops'
import {
    formatEventTitle,
    makePosterUrl,
    normalizeEvent,
    normalizeKey,
} from '../components/Events/eventsData'
import { PendingActions, ProfileFacts, StatusOverview } from '../components/Profile/redesign/ProfileOverview'
import { FlightThread, useScrollMotion } from '../components/Profile/redesign/FlightThread'
import { SectionBridge } from '../components/Profile/redesign/SectionBridge'
import { SectionNav } from '../components/Profile/redesign/SectionNav'
import { EntryPass } from '../components/Profile/redesign/EntryPass'
import { EventsList } from '../components/Profile/redesign/EventsList'
import { resolvePosterId } from '../components/Profile/redesign/EventPosters'
import { BookedStay } from '../components/Profile/redesign/StaySection'
import { eventsIn, loadPublic } from '../lib/publicData'
import { keepSame, useStable } from '../lib/sameData'
import HoldTime from '../components/Fest/HoldTime'
import { ExploreDoors } from '../components/Profile/redesign/ExploreDoors'
import { HangingIdCard } from '../components/Profile/redesign/HangingIdCard'
import { ProfileModals } from '../components/Profile/redesign/ProfileModals'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'
const mediaBase = process.env.NEXT_PUBLIC_MEDIA_BASE || host

const TICKET_NOTES = {
    NO_CONFIRMED_REGISTRATION: 'Register for an event or get a fest pass to generate your entry ticket.',
    ID_NOT_VERIFIED: 'Your ticket will be ready once your college ID and Aadhaar card are verified.',
    TICKET_NOT_SENT: 'Your ID and booking are confirmed — your gate ticket will appear here once issued by the team.',
    TICKET_NOT_ACTIVE: 'Ticket is not active yet.',
    TICKET_REVOKED: 'Your ticket was closed by the organisers. Please contact the registration desk.',
    TICKET_UNAVAILABLE: 'Your ticket could not be loaded right now. Please try again in a while.',
}

const formatEventSchedule = (start, end) => {
    const startDate = start ? new Date(start) : null
    if (!startDate || Number.isNaN(startDate.getTime())) return null
    const options = { timeZone: 'Asia/Kolkata' }
    const day = startDate.toLocaleDateString('en-IN', { ...options, weekday: 'short', day: 'numeric', month: 'short' })
    const time = (date) => date.toLocaleTimeString('en-IN', { ...options, hour: 'numeric', minute: '2-digit' })
    const endDate = end ? new Date(end) : null
    const hasEnd = endDate && !Number.isNaN(endDate.getTime())
    return `${day} · ${time(startDate)}${hasEnd ? ` – ${time(endDate)}` : ''} IST`
}

/** Mounted only once the profile is loaded, so scroll motion finds every section in place. */
function ProfileCanvas({ children }) {
    const rootRef = useRef(null)
    useScrollMotion(rootRef)
    return (
        <div ref={rootRef} className={styles.pageRoot}>
            {children}
        </div>
    )
}

function Profile() {
    const userData = useContext(AuthContext)
    const router = useRouter()

    const [profDetails, setProfDetails] = useState(userData?.state?.user || {})
    const { opening: openingDocuments, openSubmission: startSubmission } = useIdSubmission(userData?.getAuthHeaders)
    const openSubmission = useStable(startSubmission)
    const [refreshingAll, setRefreshingAll] = useState(false)
    const [accRefreshKey, setAccRefreshKey] = useState(0)
    const [hasStayRequests, setHasStayRequests] = useState(false)
    const [uploadingPhoto, setUploadingPhoto] = useState(false)
    const [profileSaving, setProfileSaving] = useState(false)

    const [myntraStatus, setMyntraStatus] = useState(null)
    const [myntraLoading, setMyntraLoading] = useState(true)

    const [activeModal, setActiveModal] = useState(null)
    const [copiedId, setCopiedId] = useState(false)
    const [lastSynced, setLastSynced] = useState('')

    const [events, setEvents] = useState({ solo: [], team: [] })
    const [catalogEvents, setCatalogEvents] = useState([])
    const [ticket, setTicket] = useState(null)
    const [payingEventId, setPayingEventId] = useState(null)
    const [loadTimedOut, setLoadTimedOut] = useState(false)
    const [retryingProfile, setRetryingProfile] = useState(false)

    const [eventsSettled, setEventsSettled] = useState(false)
    const [eventsFailed, setEventsFailed] = useState(false)
    const [meSettled, setMeSettled] = useState(false)
    const meRequested = useRef(false)

    const fest = useFestCatalog()
    useCatalogAutoRefresh(true)
    const { me, loading: meLoading, reload: reloadMe } = useFestMe()
    const checkout = useProfileCheckout({
        fest,
        me,
        meLoading,
        reloadMe,
        basePath: '/profile',
    })
    const {
        registrations: workshopRegs,
        orders: workshopOrders,
        loading: workshopsLoading,
        error: workshopsError,
        reload: reloadWorkshops,
    } = useMyWorkshops({ live: true })

    // Settled after the first load, so the 60-second background sync never blanks the page.
    useEffect(() => {
        if (meLoading) meRequested.current = true
        else if (meRequested.current) setMeSettled(true)
    }, [meLoading])

    useEffect(() => {
        if (userData?.state?.user) {
            setProfDetails(userData.state.user)
            setLoadTimedOut(false)
            return undefined
        }
        const timer = window.setTimeout(() => setLoadTimedOut(true), 5000)
        return () => window.clearTimeout(timer)
    }, [userData?.state?.user])

    useEffect(() => {
        if (!router.isReady || !profDetails?.user_id) return
        if (router.query.edit && profDetails.id_card_status !== 'VERIFIED') {
            setActiveModal('edit-profile')
            const rest = { ...router.query }
            delete rest.edit
            router.replace({ pathname: router.pathname, query: rest }, undefined, { shallow: true })
            return
        }
        if (router.query.tier || router.query.stay) {
            setActiveModal('pass-booking')
            const rest = { ...router.query }
            delete rest.tier
            delete rest.stay
            router.replace({ pathname: router.pathname, query: rest }, undefined, { shallow: true })
        }
    }, [
        router,
        router.isReady,
        router.query.edit,
        router.query.tier,
        router.query.stay,
        profDetails?.user_id,
        profDetails?.id_card_status,
    ])

    const signedIn = Boolean(userData?.state?.user)
    const fetchMyntraStatus = useStable(async () => {
        if (!signedIn) return
        try {
            const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
            const response = await fetch(`${host}/sponsors/myntra-status/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
            })
            if (response.ok) {
                const data = await response.json()
                setMyntraStatus((current) => keepSame(current, data))
            } else {
                setMyntraStatus(null)
            }
        } catch {
            setMyntraStatus(null)
        } finally {
            setMyntraLoading(false)
        }
    })
    useEffect(() => {
        fetchMyntraStatus()
    }, [signedIn, fetchMyntraStatus])

    // Only the newest request may change the page, so a late answer cannot bring back old details
    const newestRegistrations = useRef(0)
    const fetchRegistrations = useCallback(async () => {
        const request = ++newestRegistrations.current
        const isOld = () => request !== newestRegistrations.current
        if (!userData?.isAuth || !userData?.state?.user?.anwesha_id) {
            if (userData?.state?.user) setEventsSettled(true)
            return
        }
        const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
        try {
            const response = await fetch(`${host}/registration/my`, {
                method: 'GET',
                headers: {
                    ...authHeaders,
                    'Content-Type': 'application/json',
                },
            })
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`)
            }
            const data = await response.json()
            if (isOld()) return
            setEventsFailed(false)
            setTicket((current) => keepSame(current, data.ticket || null))

            const normalizeStatus = (reg) => {
                if (reg.payment_status) return String(reg.payment_status).toUpperCase()
                if (
                    reg.registration_status === 'CONFIRMED' ||
                    reg.payment_done === true ||
                    (reg.amount && reg.amount > 0 && reg.payment_status !== 'FAILED')
                ) {
                    return 'PAID'
                }
                if (reg.registration_status === 'CANCELLED') return 'CANCELLED'
                return 'PENDING'
            }

            const soloEvents = (data.solo_registrations || data.solo || data.registered_events || []).map((reg) => {
                const status = normalizeStatus(reg)
                return {
                    event_id: reg.event_id,
                    event_name: reg.event_name,
                    event_venue: reg.venue || reg.event_category || 'TBA',
                    registration_fee: reg.registration_fee || reg.amount || 0,
                    payment_done: status === 'PAID',
                    payment_status: status,
                    registration_status: reg.registration_status,
                    event_start_time: reg.start_time || reg.event_start_time || null,
                    event_end_time: reg.end_time || reg.event_end_time || null,
                    payment_url: reg.payment_url,
                }
            })

            const teamEvents = (data.team_registrations || data.team || []).map((reg) => {
                const status = normalizeStatus(reg)
                return {
                    team_id: reg.team_id,
                    team_name: reg.team_name,
                    event_id: reg.event_id,
                    event_name: reg.event_name,
                    event_venue: reg.venue || reg.event_category || 'TBA',
                    registration_fee: reg.registration_fee || reg.amount || reg.amount_paid || 0,
                    payment_done: status === 'PAID',
                    payment_status: status,
                    registration_status: reg.registration_status,
                    event_start_time: reg.start_time || reg.event_start_time || null,
                    event_end_time: reg.end_time || reg.event_end_time || null,
                    payment_url: reg.payment_url,
                    is_leader: reg.is_leader !== undefined ? reg.is_leader : true,
                    team_members: reg.team_members || reg.member_names || reg.members || [],
                }
            })

            setEvents((current) => keepSame(current, { solo: soloEvents, team: teamEvents }))
        } catch {
            if (isOld()) return
            setEventsFailed(true)
            try {
                const res = await fetch(`${host}/event/myevents`, {
                    method: 'GET',
                    redirect: 'follow',
                    headers: { ...authHeaders },
                })
                // Keep whatever is already on screen when both endpoints fail.
                if (!res.ok) return
                const result = await res.json()
                if (isOld()) return
                setEventsFailed(false)
                setEvents((current) =>
                    keepSame(current, {
                        solo: Array.isArray(result?.solo) ? result.solo : [],
                        team: Array.isArray(result?.team) ? result.team : [],
                    })
                )
            } catch {
                // Leave empty if both endpoints fail
            }
        } finally {
            if (!isOld()) setEventsSettled(true)
        }
    }, [userData?.isAuth, userData?.state?.user?.anwesha_id])

    const loadEventCatalog = useCallback(async () => {
        try {
            const lists = await Promise.all(
                ['/events', '/events/special'].map((path) => loadPublic(path).then(eventsIn).catch(() => []))
            )
            const collected = lists.flat()
            if (collected.length === 0) {
                const localRes = await fetch('/events/events_data.json').catch(() => null)
                if (localRes?.ok) {
                    const localData = await localRes.json().catch(() => null)
                    if (Array.isArray(localData)) collected.push(...localData)
                }
            }
            if (collected.length > 0) {
                setCatalogEvents(collected.map((ev) => normalizeEvent(ev, mediaBase)))
            }
        } catch {
            // Keep existing catalog fallback
        }
    }, [])

    useEffect(() => {
        fetchRegistrations()
    }, [fetchRegistrations])

    // The same for everyone, so it does not wait for or follow the account
    useEffect(() => {
        loadEventCatalog()
    }, [loadEventCatalog])

    const refreshingRef = useRef(false)
    const syncFnsRef = useRef({})
    syncFnsRef.current = {
        getUser: userData?.getUser,
        reloadMe,
        refreshCatalog: fest.refresh,
        fetchRegistrations,
        reloadWorkshops,
        fetchMyntraStatus,
    }

    const syncAllProfileData = useCallback(async ({ notify = false } = {}) => {
        if (refreshingRef.current) return
        refreshingRef.current = true
        setRefreshingAll(true)
        try {
            const {
                getUser,
                reloadMe: rMe,
                refreshCatalog,
                fetchRegistrations: fReg,
                reloadWorkshops: rWs,
                fetchMyntraStatus: rMyntra,
            } = syncFnsRef.current
            await Promise.all([
                getUser ? getUser() : Promise.resolve(null),
                rMe ? rMe() : Promise.resolve(null),
                refreshCatalog ? refreshCatalog() : Promise.resolve(null),
                fReg ? fReg() : Promise.resolve(null),
                rWs ? rWs() : Promise.resolve(null),
                rMyntra(),
            ])
            setAccRefreshKey((k) => k + 1)
            const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            setLastSynced(`Updated ${now}`)
            if (notify) toast.info('Refresh finished.')
        } finally {
            refreshingRef.current = false
            setRefreshingAll(false)
        }
    }, [])

    const lastFocusSyncRef = useRef(0)
    useEffect(() => {
        if (!userData?.isAuth) return undefined
        let intervalId = null
        const syncIfStale = () => {
            const now = Date.now()
            if (now - lastFocusSyncRef.current < 5000) return
            lastFocusSyncRef.current = now
            syncAllProfileData({ notify: false })
        }
        const stop = () => {
            if (intervalId) window.clearInterval(intervalId)
            intervalId = null
        }
        const start = () => {
            stop()
            intervalId = window.setInterval(() => {
                syncAllProfileData({ notify: false })
            }, 60000)
        }
        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                syncIfStale()
                start()
            } else {
                stop()
            }
        }
        if (document.visibilityState === 'visible') start()
        document.addEventListener('visibilitychange', onVisibility)
        window.addEventListener('focus', syncIfStale)
        return () => {
            stop()
            document.removeEventListener('visibilitychange', onVisibility)
            window.removeEventListener('focus', syncIfStale)
        }
    }, [userData?.isAuth, syncAllProfileData])

    useEffect(() => {
        if (!checkout.confirmed) return
        toast.success('Pass / stay booking confirmed!')
        setActiveModal(null)
        syncAllProfileData({ notify: false })
    }, [checkout.confirmed, syncAllProfileData])

    const scrolledWorkshopHash = useRef(false)
    useEffect(() => {
        if (scrolledWorkshopHash.current || typeof window === 'undefined') return
        if (window.location.hash === '#my-workshops') {
            scrolledWorkshopHash.current = true
            const target = document.getElementById('events')
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
    }, [workshopsLoading, workshopRegs.length])

    const handlePhotoUpload = async (file) => {
        if (!file) return
        if (profDetails.id_card_status === 'VERIFIED') {
            toast.error('Profile update is blocked as ID card is VERIFIED.')
            return
        }
        setUploadingPhoto(true)
        try {
            const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
            const urlRes = await fetch(
                `${host}/users/profile/upload-url?fileName=${encodeURIComponent(
                    file.name
                )}&contentType=${encodeURIComponent(file.type)}`,
                {
                    method: 'GET',
                    headers: { ...authHeaders },
                }
            )
            const urlData = await urlRes.json()
            if (!urlData.success) throw new Error(urlData.message || 'Failed to get upload URL')

            const s3Res = await fetch(urlData.uploadUrl, {
                method: 'PUT',
                body: file,
                headers: { 'Content-Type': file.type },
            })
            if (!s3Res.ok) throw new Error('Failed to upload to S3')

            const profileRes = await fetch(`${host}/users/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
                body: JSON.stringify({ profile_photo: urlData.fileKey }),
            })
            const profileData = await profileRes.json()
            if (!profileData.success) throw new Error(profileData.message || 'Failed to update profile photo')

            toast.success('Profile photo updated successfully!')
            if (userData.getUser) await userData.getUser()
        } catch (error) {
            toast.error(error.message || 'Error uploading photo')
        } finally {
            setUploadingPhoto(false)
        }
    }

    const saveProfile = async (nextValues) => {
        setProfileSaving(true)
        try {
            const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
            const res = await fetch(`${host}/users/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
                body: JSON.stringify(nextValues),
            })
            const data = await res.json()
            if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update profile')
            const mergedLocal = {
                ...profDetails,
                ...nextValues,
                college_name: nextValues.collage_name ?? profDetails.college_name,
            }
            setProfDetails(mergedLocal)
            if (userData?.setUser) {
                userData.setUser((prev) => ({ ...(prev || {}), ...mergedLocal }))
            }
            toast.success('Profile updated successfully!')
            await Promise.all([
                userData.getUser ? userData.getUser() : Promise.resolve(null),
                reloadMe(),
                fetchRegistrations(),
            ])
            return true
        } catch (error) {
            toast.error(error.message || 'Error updating profile')
            return false
        } finally {
            setProfileSaving(false)
        }
    }

    const handleChangePassword = async (currentPassword, newPassword) => {
        try {
            const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
            const response = await fetch(`${host}/users/change-password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders,
                },
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword,
                }),
            })
            const data = await response.json().catch(() => ({}))
            if (response.ok && data.success !== false) {
                toast.success(data.message || 'Password updated successfully!')
                return null
            }
            return data.message || data.error || 'Unable to change password. Please check your current password.'
        } catch {
            return 'Network error while updating password.'
        }
    }

    const handlePayShowcaseItem = useStable(async (item) => {
        if (!item?.payDomain || !item?.payEventId) return
        const authHeaders = userData?.getAuthHeaders ? userData.getAuthHeaders() : {}
        setPayingEventId(item.payKey)
        try {
            toast.info('Initiating secure payment gateway...', { autoClose: 2000 })
            await startPayment({
                domain: item.payDomain,
                referenceId: item.payEventId,
                teamId: item.payTeamId || null,
                authHeaders,
            })
        } catch (error) {
            toast.error(error.message || 'Payment Error. Please try again.')
        } finally {
            setPayingEventId(null)
        }
    })

    const handleConfirmLogout = () => {
        if (userData?.logout) {
            userData.logout('You have been logged out.')
        }
        router.push('/userLogin')
    }

    const handleCopyId = useStable(async () => {
        try {
            await navigator.clipboard.writeText(String(profDetails.anwesha_id))
            setCopiedId(true)
            window.setTimeout(() => setCopiedId(false), 1800)
            toast.success('Anwesha ID copied', { autoClose: 2000 })
        } catch {
            toast.error('Could not copy. Please copy it manually.')
        }
    })

    const handleRefreshPass = useCallback(() => syncAllProfileData({ notify: true }), [syncAllProfileData])
    const handleStatusSync = useCallback(() => syncAllProfileData({ notify: false }), [syncAllProfileData])

    const scrollTo = useCallback((id) => {
        const el = document.getElementById(id)
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, [])

    // The modal only finishes an order already on hold. New passes are bought on the pass page.
    const openBooking = useCallback(() => setActiveModal('pass-booking'), [])
    const goToPasses = useCallback(() => router.push('/anweshapass#passes'), [router])
    const openEditProfile = useCallback(() => setActiveModal('edit-profile'), [])
    const openChangePassword = useCallback(() => setActiveModal('change-password'), [])
    const openChangePhoto = useCallback(() => setActiveModal('avatar'), [])
    const openLogout = useCallback(() => setActiveModal('logout'), [])
    const handleStaysLoaded = useCallback((list) => setHasStayRequests(list.length > 0), [])

    const idVerified = profDetails?.id_card_status === 'VERIFIED'
    const collegeName = profDetails?.collage_name || profDetails?.college_name || ''
    const entitlement = me?.entitlement
    const pass = entitlement?.pass || null
    const stay = entitlement?.accommodation || null
    const memberships = me?.memberships || []

    const passActive = Boolean(pass && ['ACTIVE', 'PAYMENT_DUE'].includes(pass.status))
    const stayActive = Boolean(stay && ['ACTIVE', 'PAYMENT_DUE'].includes(stay.status))

    const unpaidOrder = (me?.orders || []).find(
        (order) =>
            order.channel === 'WEBSITE' &&
            order.status === 'PENDING_PAYMENT' &&
            (order.payment_review_id || Date.parse(order.hold_expires_at || '') > Date.now())
    )

    const reviewingWorkshopOrders = useMemo(() => (workshopOrders || []).filter(isUnderReview), [workshopOrders])
    const reviewNotices = useMemo(
        () =>
            reviewingWorkshopOrders.length > 0 ? (
                <div className={styles.stack}>
                    {reviewingWorkshopOrders.map((order) => (
                        <ReviewNotice key={order.order_id} paymentId={order.payment_review_id}>
                            {`We received your payment details for ${
                                joinTitles(orderWorkshopTitles(order)) || `booking ${order.order_id}`
                            }. Your registration appears here once the Anwesha team verifies the payment.`}
                        </ReviewNotice>
                    ))}
                </div>
            ) : null,
        [reviewingWorkshopOrders]
    )

    const eventCatalogLookup = useMemo(() => {
        const byId = new Map()
        const byName = new Map()
        ;(catalogEvents || []).forEach((ev) => {
            if (ev.id) byId.set(String(ev.id), ev)
            if (ev._id) byId.set(String(ev._id), ev)
            const key = normalizeKey(ev.title || ev.rawName)
            if (key) byName.set(key, ev)
        })
        return { byId, byName }
    }, [catalogEvents])

    const showcaseItems = useMemo(() => {
        const list = []
        const resolveEventInfo = (e) => {
            const rawTitle = e.event_name || 'Event Registration'
            const cleanTitle = formatEventTitle(rawTitle).title || rawTitle
            const match =
                eventCatalogLookup.byId.get(String(e.event_id || '')) ||
                eventCatalogLookup.byName.get(normalizeKey(cleanTitle)) ||
                eventCatalogLookup.byName.get(normalizeKey(rawTitle))
            const explicitPoster = e.poster_url || e.poster
            const posterUrl = explicitPoster
                ? makePosterUrl(explicitPoster, mediaBase)
                : match?.poster || null
            return {
                title: match?.title || cleanTitle,
                posterUrl,
                description: match?.shortDescription || '',
                href: match?.href || (e.event_id ? `/events/${encodeURIComponent(e.event_id)}` : undefined),
            }
        }

        ;(events.solo || []).forEach((e, idx) => {
            const status = (e.payment_status || (e.payment_done ? 'PAID' : 'PENDING')).toUpperCase()
            const statusTone = ['PAID', 'CONFIRMED', 'SUCCESS'].includes(status)
                ? 'success'
                : status === 'PENDING'
                ? 'warning'
                : status === 'FAILED'
                ? 'danger'
                : 'neutral'
            const statusLabel =
                status === 'PAID' || status === 'SUCCESS'
                    ? 'Paid'
                    : status === 'CONFIRMED'
                    ? 'Confirmed'
                    : status === 'PENDING'
                    ? 'Payment due'
                    : status === 'FAILED'
                    ? 'Payment failed'
                    : 'Cancelled'
            const schedule = formatEventSchedule(e.event_start_time, e.event_end_time)
            const venue = e.event_venue && e.event_venue !== 'TBA' ? e.event_venue : 'Campus Venue'
            const resolved = resolveEventInfo(e)
            list.push({
                id: `solo-${e.event_id}-${idx}`,
                title: resolved.title,
                kindLabel: 'Solo event',
                subtitle: schedule || statusLabel,
                schedule,
                venue,
                description: resolved.description,
                posterUrl: resolved.posterUrl,
                posterKey: resolvePosterId(resolved.title, list.length),
                href: resolved.href,
                ctaLabel: 'View event',
                statusLabel,
                statusTone,
                amountLabel: Number(e.registration_fee) > 0 ? formatINR(e.registration_fee) : null,
                canPay:
                    (status === 'PENDING' || status === 'FAILED') &&
                    String(e.registration_status || '').toUpperCase() !== 'CANCELLED',
                payKey: String(e.event_id),
                payDomain: 'SOLO_EVENT',
                payEventId: e.event_id,
                payLabel: status === 'FAILED' ? 'Retry payment' : 'Pay now',
            })
        })
        ;(events.team || []).forEach((e, idx) => {
            const status = (e.payment_status || (e.payment_done ? 'PAID' : 'PENDING')).toUpperCase()
            const statusTone = ['PAID', 'CONFIRMED', 'SUCCESS'].includes(status)
                ? 'success'
                : status === 'PENDING'
                ? 'warning'
                : status === 'FAILED'
                ? 'danger'
                : 'neutral'
            const statusLabel =
                status === 'PAID' || status === 'SUCCESS'
                    ? 'Paid'
                    : status === 'CONFIRMED'
                    ? 'Confirmed'
                    : status === 'PENDING'
                    ? 'Payment due'
                    : status === 'FAILED'
                    ? 'Payment failed'
                    : 'Cancelled'
            const schedule = formatEventSchedule(e.event_start_time, e.event_end_time)
            const venue = e.event_venue && e.event_venue !== 'TBA' ? e.event_venue : 'Campus Venue'
            const members = (e.team_members || []).map((m) => m?.anwesha_id || m).filter(Boolean)
            const resolved = resolveEventInfo(e)
            list.push({
                id: `team-${e.team_id || e.event_id}-${idx}`,
                title: resolved.title,
                kindLabel: 'Team event',
                subtitle: e.team_name ? `Team · ${e.team_name}` : schedule || statusLabel,
                schedule,
                venue,
                teamName: e.team_name || null,
                members,
                description: resolved.description,
                posterUrl: resolved.posterUrl,
                posterKey: resolvePosterId(resolved.title, list.length),
                href: resolved.href,
                ctaLabel: 'View event',
                statusLabel,
                statusTone,
                amountLabel: Number(e.registration_fee) > 0 ? formatINR(e.registration_fee) : null,
                canPay:
                    (status === 'PENDING' || status === 'FAILED') &&
                    String(e.registration_status || '').toUpperCase() !== 'CANCELLED',
                payKey: String(e.team_id || e.event_id),
                payDomain: 'TEAM_EVENT',
                payEventId: e.event_id,
                payTeamId: e.team_id,
                payLabel: status === 'FAILED' ? 'Retry payment' : 'Pay now',
            })
        })
        ;(workshopRegs || []).forEach((reg, idx) => {
            const regStatus = REGISTRATION_STATUS[reg.status] || {
                label: String(reg.status || 'Registered').replace(/_/g, ' '),
                tone: 'info',
            }
            const online = reg.mode === 'ONLINE'
            const active = isRegistrationActive(reg)
            const meetingUrl = online && active && reg.meeting?.live ? safeExternalUrl(reg.meeting?.link) : null
            const dates = workshopDates(reg)
            list.push({
                id: `workshop-${reg.workshop_id}-${reg.order_id || idx}`,
                title: reg.title || 'Workshop',
                kindLabel: `Workshop · ${modeLabel(reg.mode)}`,
                subtitle: dates || modeLabel(reg.mode),
                schedule: dates || null,
                durationLabel: reg.duration_label || null,
                venue: online ? (meetingUrl ? 'Live session ready' : 'Online session') : reg.venue || 'IIT Patna',
                statusLabel: meetingUrl ? 'Live now' : regStatus.label,
                statusTone: meetingUrl ? 'success' : regStatus.tone === 'gold' ? 'warning' : regStatus.tone,
                posterUrl: safePosterUrl(reg.poster_url) || null,
                posterKey: resolvePosterId(reg.title, list.length),
                href: '/workshops',
                ctaLabel: 'Workshops',
                amountLabel: Number(reg.amount) > 0 ? `${formatINR(reg.amount)} paid` : 'Free registration',
                meetingUrl,
            })
        })
        return list
    }, [events.solo, events.team, workshopRegs, eventCatalogLookup])

    const gateQrToken = useMemo(() => {
        if (!ticket?.available) return ''
        if (typeof ticket?.token === 'string' && ticket.token) return ticket.token
        if (!ticket?.link) return ''
        const idx = ticket.link.indexOf('token=')
        if (idx === -1) return ''
        try {
            return decodeURIComponent(ticket.link.slice(idx + 6).split('&')[0])
        } catch {
            return ''
        }
    }, [ticket])

    const handleRetryProfile = async () => {
        if (retryingProfile) return
        setRetryingProfile(true)
        setLoadTimedOut(false)
        try {
            if (userData?.getUser) await userData.getUser()
        } finally {
            setRetryingProfile(false)
        }
    }

    const statusItems = useRef([])

    if (!userData?.state?.user) {
        return (
            <div className={styles.pageRoot}>
                <div className={styles.centered}>
                    <Loader label={loadTimedOut ? 'Still waiting for your profile…' : 'Loading your profile…'} />
                    {loadTimedOut && (
                        <div className={styles.empty}>
                            <h1 className={styles.subTitle}>We couldn’t load your profile yet</h1>
                            <p className={styles.small}>
                                Check your internet connection and try again, or sign in again.
                            </p>
                            <div className={`${styles.actions} justify-center`}>
                                <button
                                    type="button"
                                    disabled={retryingProfile}
                                    onClick={handleRetryProfile}
                                    className={styles.btnPrimary}
                                >
                                    {retryingProfile ? 'Retrying…' : 'Try again'}
                                </button>
                                <Link href="/userLogin?callbackUrl=/profile" className={styles.btn}>
                                    Go to login
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )
    }

    const idStatus = profDetails?.id_card_status
    const profileComplete = Boolean(profDetails.full_name && profDetails.phone_number && collegeName)
    const stayStatusLabel = stay ? ENTITLEMENT_STATUS[stay.status]?.label || stay.status : ''
    const ticketLink = ticket?.available && ticket?.link ? ticket.link : null
    const ticketNote = ticket?.reason ? TICKET_NOTES[ticket.reason] || '' : ''
    const payable = showcaseItems.filter((item) => item.canPay)
    const daysToGo = fest.festStartsAt ? Math.ceil((new Date(fest.festStartsAt).getTime() - Date.now()) / 86400000) : 0

    const eventsUnavailable = eventsFailed || Boolean(workshopsError)
    const missing = [
        meSettled && !me && 'your pass and stay',
        eventsUnavailable && 'your registrations',
        fest.error && 'pass and stay prices',
    ].filter(Boolean)

    // Everything this student still has to do, most urgent first: money with a deadline, then
    // documents, then bookings. When nothing is left, one entry says so.
    const getTasks = () => {
        const tasks = []
        if (unpaidOrder && !unpaidOrder.payment_review_id) {
            tasks.push({
                id: 'order',
                title: 'Finish paying for your booking',
                text: (
                    <>
                        Order {unpaidOrder.order_id} is held for you
                        <HoldTime until={unpaidOrder.hold_expires_at} />. Pay before the hold expires to keep it.
                    </>
                ),
                actionLabel: 'Complete payment',
                onAction: openBooking,
            })
        }
        payable.forEach((item) => {
            const retry = item.payLabel === 'Retry payment'
            tasks.push({
                id: `pay-${item.id}`,
                title: `${retry ? 'Retry your payment' : 'Pay'}${
                    item.amountLabel ? ` ${retry ? 'of ' : ''}${item.amountLabel}` : ''
                } for ${item.title}`,
                text: 'Your registration is confirmed once the payment goes through.',
                actionLabel: item.payLabel,
                busy: payingEventId === item.payKey,
                onAction: () => handlePayShowcaseItem(item),
            })
        })
        if (idStatus === 'REJECTED' || idStatus === 'REQUESTED') {
            const rejected = idStatus === 'REJECTED'
            tasks.push({
                id: 'documents',
                title: rejected ? 'Upload your documents again' : 'Upload your documents',
                text: rejected
                    ? 'We couldn’t verify the last ones. Add your Aadhaar card (PDF without a password) and college ID (PNG, JPG or JPEG) again.'
                    : 'Your registration is done. Add your Aadhaar card (PDF without a password) and college ID (PNG, JPG or JPEG) for entry.',
                actionLabel: rejected ? 'Re-upload documents' : 'Upload documents',
                busy: openingDocuments,
                onAction: openSubmission,
            })
        }
        if (!profileComplete && !idVerified) {
            tasks.push({
                id: 'profile',
                title: 'Complete your profile',
                text: 'Add your name, mobile number and college so we can issue your pass.',
                actionLabel: 'Complete profile',
                onAction: openEditProfile,
            })
        }
        if (missing.length > 0) {
            tasks.push({
                id: 'missing',
                title: 'Some of your details didn’t load',
                text: `We couldn’t load ${missing.join(' or ')}. Try again before you book or pay.`,
                actionLabel: 'Try again',
                busy: refreshingAll,
                onAction: handleRefreshPass,
            })
        }
        if (me && !passActive && !unpaidOrder && fest.passesLive) {
            tasks.push({
                id: 'pass',
                title: 'Get your fest pass',
                text:
                    fest.withStay && checkout.packagePrice
                        ? `${formatINR(checkout.packagePrice)} for all 3 days, with a bed on campus.`
                        : `Passes start at ${formatINR(fest.startingPrice)}.`,
                actionLabel: 'Get a pass',
                onAction: goToPasses,
            })
        }
        if (tasks.length > 0) return tasks
        if (!meSettled || !eventsSettled || fest.loading) {
            return [
                {
                    id: 'checking',
                    tone: 'waiting',
                    title: 'Checking your bookings…',
                    text: 'This takes a few seconds.',
                },
            ]
        }
        return [
            ticketLink
                ? {
                      id: 'ticket',
                      tone: 'done',
                      title: 'Your entry ticket is ready',
                      text: 'It covers your pass, events and stay. Show the QR at the gate.',
                      actionLabel: 'View ticket',
                      href: ticketLink,
                  }
                : {
                      id: 'clear',
                      tone: 'done',
                      title: 'Nothing to do right now',
                      text: ticketNote || 'We’ll show it here when something needs your attention.',
                      actionLabel: 'Explore events',
                      onAction: () => scrollTo('explore'),
                  },
        ]
    }

    const passStatus = passActive
        ? { value: passName(pass.tier, pass.label), note: ENTITLEMENT_STATUS[pass.status]?.label, tone: 'good' }
        : !meSettled
        ? { value: 'Checking…' }
        : !me
        ? { value: 'Unavailable', note: 'Try refreshing' }
        : { value: 'No pass yet', note: fest.passesLive ? 'On sale now' : 'Not on sale yet' }

    const idCheckStatus = idVerified
        ? { value: 'Verified', note: 'Ready for the gate', tone: 'good' }
        : idStatus === 'REJECTED'
        ? { value: 'Not accepted', note: 'Upload again', tone: 'due' }
        : idStatus === 'UPLOADED'
        ? { value: 'Under verification', note: 'We’ll email you', tone: 'wait' }
        : idStatus === 'REQUESTED'
        ? { value: 'Documents needed', note: 'Upload now', tone: 'due' }
        : { value: 'Not needed yet', note: 'Opens after payment' }

    const stayStatus = stayActive && {
        value: stayName(stay.variant, stay.label),
        note: stay.room_number ? `Room ${stay.room_number}` : 'Room not allotted yet',
        tone: stay.room_number ? 'good' : 'wait',
    }

    const openOrder = Boolean(unpaidOrder && !unpaidOrder.payment_review_id)
    const dueCount = payable.length + (openOrder ? 1 : 0)
    const paymentsInReview = Boolean(unpaidOrder?.payment_review_id) || reviewingWorkshopOrders.length > 0
    const payLater = [pass, stay].some((entry) => entry?.status === 'PAYMENT_DUE')
    const paymentStatus =
        dueCount > 0
            ? {
                  value: `${dueCount} due`,
                  note:
                      dueCount === 1 && payable[0]?.amountLabel
                          ? `${payable[0].amountLabel}, ${payable[0].title}`
                          : 'Pay to confirm',
                  tone: 'due',
                  level: 0.25,
              }
            : !meSettled || !eventsSettled
            ? { value: 'Checking…', level: 0 }
            : !me || eventsUnavailable
            ? { value: 'Unavailable', note: 'Try refreshing', level: 0 }
            : paymentsInReview
            ? { value: 'Under review', note: 'We’re verifying it', tone: 'wait', level: 0.6 }
            : payLater
            ? { value: 'Pay later', note: 'For your booking', tone: 'wait', level: 0.6 }
            : { value: 'Nothing due', note: 'All clear', tone: 'good', level: 1 }

    // level drives each meter and the folding paper: 0 not started, 1 in place.
    const statuses = keepSame(statusItems.current, [
        {
            id: 'pass',
            label: 'Festival pass',
            target: 'passes',
            level: passActive ? 1 : unpaidOrder ? 0.5 : 0,
            ...passStatus,
        },
        { id: 'payment', label: 'Payments', target: 'pending', ...paymentStatus },
        {
            id: 'documents',
            label: 'Documents',
            target: 'id-verification',
            level: idVerified ? 1 : idStatus === 'UPLOADED' ? 0.6 : 0,
            ...idCheckStatus,
        },
        // Only once a stay is booked
        ...(stayActive
            ? [{ id: 'stay', label: 'Accommodation', target: 'accommodation', level: 1, ...stayStatus }]
            : []),
    ])
    statusItems.current = statuses

    // Whether we know what this student already holds. Until then, nothing offers to sell it again.
    const holdings = me ? 'ready' : meSettled ? 'failed' : 'loading'
    // The server opens the document form only once a pass, stay or event is paid for.
    const documentsAsked = idStatus === 'REQUESTED' || idStatus === 'REJECTED'
    const documentsDone = idVerified || idStatus === 'UPLOADED'
    const checklist = [
        {
            label: 'Complete your profile',
            done: profileComplete,
            action: idVerified ? null : openEditProfile,
        },
        { label: 'Get a fest pass', done: passActive, action: goToPasses, needsHoldings: true },
        // {
        //     label: 'Book a campus stay (optional)',
        //     done: stayActive,
        //     action: () => scrollTo('accommodation'),
        //     needsHoldings: true,
        // },
        {
            label: 'Upload your documents',
            done: documentsDone,
            action: documentsAsked ? openSubmission : null,
            waiting: documentsAsked ? '' : 'After payment',
        },
    ].map((item) => {
        const unknown = Boolean(item.needsHoldings && !item.done && holdings !== 'ready')
        return {
            ...item,
            action: unknown ? null : item.action,
            state: item.done ? 'Done' : item.waiting ? item.waiting : !unknown ? 'To do' : holdings === 'loading' ? 'Checking…' : 'Unavailable',
        }
    })

    return (
        <>
            <Head>
                <title>Profile - Anwesha 2027</title>
                <meta name="description" content="Anwesha 2027 Participant Profile" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>

            <ProfileCanvas>
                <header id="top" className={styles.scene}>
                    <div className={styles.sky} aria-hidden="true">
                        <img src="/home27/hero/layer-bird.webp" alt="" className={styles.flyby} />
                        <SectionBridge scene="boat" className={styles.bridgeHero} />
                    </div>
                    <div className={styles.container}>
                        <div className={styles.desk}>
                            <h1 className={styles.welcome}>
                                Welcome{profDetails.full_name ? `, ${profDetails.full_name}` : ' to Anwesha'}
                            </h1>
                            <HangingIdCard
                                name={profDetails.full_name}
                                anweshaId={profDetails.anwesha_id}
                                photoUrl={profDetails.profile_photo_url}
                                passLabel={passActive ? passName(pass.tier, pass.label) : ''}
                                qrToken={gateQrToken}
                                copied={copiedId}
                                onCopyId={handleCopyId}
                            />
                            <div className={styles.deskMain}>
                                <ProfileFacts
                                    profile={profDetails}
                                    institute={collegeName}
                                    locked={idVerified}
                                    festDates={fest.dateRange}
                                    daysToGo={daysToGo}
                                    onEdit={openEditProfile}
                                    onChangePassword={openChangePassword}
                                    onChangePhoto={openChangePhoto}
                                    onLogout={openLogout}
                                />
                                <StatusOverview items={statuses} onNavigate={scrollTo} />
                                <PendingActions
                                    tasks={getTasks()}
                                    ready={statuses.filter((item) => item.level === 1).length}
                                    total={statuses.length}
                                />
                            </div>
                        </div>
                    </div>
                </header>

                <main>
                    <SectionNav onNavigate={scrollTo} />

                    {!myntraLoading && myntraStatus && myntraStatus.is_myntra_registered === false && (
                        <div className={`${styles.container} ${styles.belowNav}`}>
                            <section className={styles.notice}>
                                <div>
                                    <h2 className={styles.subTitle}>Register on Myntra for Pronite entry</h2>
                                    <p>
                                        Myntra registration is mandatory for Pronite entry and your account has not
                                        linked yet.
                                    </p>
                                </div>
                                <a
                                    href="https://myntra.onelink.me/dNYC/psb0vkzt?af_qr=true"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.btn}
                                >
                                    Open Myntra app
                                </a>
                            </section>
                        </div>
                    )}

                    <FlightThread>
                        <section
                            id="passes"
                            className={`${styles.chapter} ${styles.chapterPass}`}
                            data-chapter
                            aria-labelledby="passes-title"
                        >
                            <div className={styles.beams} aria-hidden="true" />
                            <img src="/home27/hero/passes-crowd-900.webp" alt="" className={styles.crowd} loading="lazy" />
                            <div className={styles.container} data-reveal>
                                <div className={styles.sectionHead}>
                                    <h2 id="passes-title" className={styles.sectionTitle}>
                                        Festival pass
                                    </h2>
                                </div>

                                {unpaidOrder?.payment_review_id && (
                                    <ReviewNotice paymentId={unpaidOrder.payment_review_id} className="mb-4">
                                        We received your payment details for booking {unpaidOrder.order_id}. The Anwesha
                                        team is verifying them right now.
                                    </ReviewNotice>
                                )}

                                <div className={styles.passGrid}>
                                    <EntryPass
                                        anweshaId={profDetails.anwesha_id}
                                        pass={pass}
                                        passActive={passActive}
                                        source={entitlement?.source}
                                        qrToken={gateQrToken}
                                        ticketLink={ticketLink}
                                        ticketNote={ticketNote}
                                        isRefreshing={refreshingAll}
                                        lastSynced={lastSynced}
                                        onRefresh={handleRefreshPass}
                                        onGetPass={goToPasses}
                                        offers={checkout.passes}
                                        holdings={holdings}
                                    />

                                    <div id="id-verification" className={styles.anchor}>
                                        <h3 className={styles.subTitle}>Before you arrive</h3>
                                        <ul className={styles.checklist}>
                                            {checklist.map((item) => {
                                                const content = (
                                                    <>
                                                        <span
                                                            className={`${styles.checkMark} ${
                                                                item.done ? styles.checkMarkDone : ''
                                                            }`}
                                                            aria-hidden="true"
                                                        >
                                                            {item.done && <Check size={15} strokeWidth={3} />}
                                                        </span>
                                                        <span className={styles.checkLabel}>{item.label}</span>
                                                        <span className={item.done ? styles.good : styles.small}>
                                                            {item.state}
                                                        </span>
                                                    </>
                                                )
                                                return (
                                                    <li key={item.label}>
                                                        {item.done || !item.action ? (
                                                            <div className={styles.checkRow}>{content}</div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className={styles.checkRow}
                                                                onClick={item.action}
                                                            >
                                                                {content}
                                                            </button>
                                                        )}
                                                    </li>
                                                )
                                            })}
                                        </ul>
                                        {!documentsAsked && !documentsDone && (
                                            <p className={`${styles.small} mt-3`}>
                                                You don’t need to upload documents before buying a pass. The upload
                                                opens here after you pay for a pass, stay or event. Keep your Aadhaar
                                                card (PDF without a password) and college ID (PNG, JPG or JPEG) ready.
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Only for people who booked: their room, and any payment or cancellation */}
                                <div
                                    id="accommodation"
                                    className={`${styles.anchor} mt-10`}
                                    hidden={!stay && !hasStayRequests}
                                >
                                    {stay && (
                                        <BookedStay
                                            stay={stay}
                                            stayActive={stayActive}
                                            statusLabel={stayStatusLabel}
                                        />
                                    )}
                                    <MyAccommodation
                                        getAuthHeaders={userData?.getAuthHeaders}
                                        refreshKey={accRefreshKey}
                                        onLoaded={handleStaysLoaded}
                                    />
                                </div>

                                <div className={`${styles.stack} mt-10`}>
                                    <IdSubmissionCard
                                        status={idStatus}
                                        getAuthHeaders={userData?.getAuthHeaders}
                                        onOpen={openSubmission}
                                        opening={openingDocuments}
                                        onStatusSync={handleStatusSync}
                                    />

                                    {memberships.length > 0 && (
                                        <div>
                                            <h3 className={`${styles.subTitle} mb-2 mt-3`}>
                                                Group &amp; contingent registrations
                                            </h3>
                                            <ul className={styles.rows}>
                                                {memberships.map((membership) => {
                                                    const leader = membership.role === 'LEADER'
                                                    return (
                                                        <li
                                                            key={`${membership.form_id}-${membership.role}`}
                                                            className={styles.membership}
                                                        >
                                                            <div>
                                                                <p>
                                                                    <strong>
                                                                        {membership.title || 'Registration'}
                                                                    </strong>{' '}
                                                                    <span className={styles.tag}>
                                                                        {leader ? 'Leader' : 'Member'}
                                                                    </span>
                                                                </p>
                                                                <p className={styles.small}>
                                                                    {FORM_TYPE_LABEL[membership.form_type] ||
                                                                        'Registration'}
                                                                    {membership.target_college
                                                                        ? `, ${membership.target_college}`
                                                                        : ''}
                                                                </p>
                                                                {!leader && (
                                                                    <p className={styles.small}>
                                                                        Your leader manages this registration. You only
                                                                        see your own pass and events here.
                                                                    </p>
                                                                )}
                                                            </div>
                                                            {leader && (
                                                                <Link
                                                                    href={`/portal/${encodeURIComponent(
                                                                        membership.form_id
                                                                    )}`}
                                                                    className={styles.btn}
                                                                >
                                                                    Open leader portal
                                                                </Link>
                                                            )}
                                                        </li>
                                                    )
                                                })}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>

                        <EventsList
                            items={showcaseItems}
                            failed={eventsUnavailable}
                            loading={!eventsSettled || workshopsLoading}
                            payingId={payingEventId}
                            onPayItem={handlePayShowcaseItem}
                            reviewNotices={reviewNotices}
                        />

                        {/* The accommodation offer is on the home and accommodation pages, so it is not repeated here.
                            A booked stay shows in the pass section above.
                        <StaySection
                            stay={stay}
                            stayActive={stayActive}
                            statusLabel={stayStatusLabel}
                            variants={fest.stayVariants}
                            bedGender={checkout.bedGender}
                            loading={fest.loading}
                            holdings={holdings}
                            onChoose={openBooking}
                        />
                        */}

                        <ExploreDoors />
                    </FlightThread>
                </main>

                <ProfileModals
                    activeModal={activeModal}
                    onClose={() => setActiveModal(null)}
                    profDetails={profDetails}
                    idVerified={idVerified}
                    onUploadPhoto={handlePhotoUpload}
                    uploadingPhoto={uploadingPhoto}
                    onSaveProfile={saveProfile}
                    profileSaving={profileSaving}
                    onChangePassword={handleChangePassword}
                    fest={fest}
                    checkout={checkout}
                    onConfirmLogout={handleConfirmLogout}
                />
            </ProfileCanvas>
        </>
    )
}

export default Profile
