import { useCallback, useEffect, useState } from 'react'
import { BedDouble, CheckCircle2, Crown, FileText, Ticket, Users } from 'lucide-react'
import { toast } from 'react-toastify'
import { api } from '../../lib/api'
import { ENTITLEMENT_STATUS, FORM_TYPE_LABEL, PAY_LATER_NOTE, describeDays, genderLabel, passName, stayDescription, stayName } from '../../lib/fest'
import AadharUploadModal from '../Fest/AadharUploadModal'
import ReviewNotice from '../ExternalPayment/ReviewNotice'
import { Alert, Badge, Button, ButtonLink, Spinner } from '../Fest/ui'
import ui from '../../styles/profile-page.module.css'

const SOURCE_LABEL = {
    WEBSITE: 'Bought on the website',
    GROUP: 'Booked by your group leader',
    CONTINGENT: 'Booked by your contingent leader',
}

function StatusBadge({ status }) {
    const copy = ENTITLEMENT_STATUS[status] || { label: status || 'Unknown', tone: 'neutral' }
    return <Badge tone={copy.tone}>{copy.label}</Badge>
}

function Block({ icon: Icon, title, children }) {
    return (
        <div className="flex h-full flex-col gap-3 rounded-2xl border border-[rgba(178,83,255,0.22)] bg-[rgba(55,15,88,0.35)] p-5">
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#a99bbb]">
                <Icon size={16} aria-hidden="true" />
                {title}
            </p>
            {children}
        </div>
    )
}

function PassBlock({ pass, source }) {
    if (!pass) {
        return (
            <Block icon={Ticket} title="Fest pass">
                <p className="text-base font-semibold text-white">No fest pass yet</p>
                <p className="text-sm text-[#d6cce3]">Get a 1-day, 2-day or 3-day pass to enter the fest.</p>
                <ButtonLink href="/anweshapass#passes" size="sm" className="mt-auto self-start">
                    Get a pass
                </ButtonLink>
            </Block>
        )
    }
    return (
        <Block icon={Ticket} title="Fest pass">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-bold text-white">{passName(pass.tier, pass.label)}</p>
                <StatusBadge status={pass.status} />
            </div>
            <ul className="flex flex-wrap gap-2" aria-label="Valid days">
                {[1, 2, 3].map((day) => {
                    const valid = (pass.valid_days || []).map(Number).includes(day)
                    return (
                        <li
                            key={day}
                            className={valid ? 'rounded-full bg-[rgba(239,200,103,0.15)] px-3 py-1 text-xs font-semibold text-[#efc867]' : 'rounded-full bg-white/5 px-3 py-1 text-xs text-[#7d6c89] line-through'}
                        >
                            Day {day}
                            <span className="sr-only">{valid ? ' valid' : ' not included'}</span>
                        </li>
                    )
                })}
            </ul>
            <p className="text-sm text-[#d6cce3]">Valid for {describeDays(pass.valid_days)}</p>
            {source && <p className="text-xs text-[#a99bbb]">{SOURCE_LABEL[source] || source}</p>}
            {pass.status === 'PAYMENT_DUE' && <p className="text-xs text-amber-200">{PAY_LATER_NOTE}</p>}
            {pass.status === 'REVOKED' && <Alert tone="danger">This pass was revoked by the organisers. Please contact the registration desk.</Alert>}
            {pass.status === 'CANCELLED' && <Alert tone="info">This pass was cancelled. You can buy a new one from the passes page.</Alert>}
        </Block>
    )
}

function StayBlock({ stay, hasPass }) {
    if (!stay) {
        return (
            <Block icon={BedDouble} title="Accommodation">
                <p className="text-base font-semibold text-white">No stay booked</p>
                <p className="text-sm text-[#d6cce3]">On-campus beds cover all 3 days and are booked along with a pass.</p>
                {hasPass && (
                    <ButtonLink href="/anweshapass#stay" variant="secondary" size="sm" className="mt-auto self-start">
                        Add a stay
                    </ButtonLink>
                )}
            </Block>
        )
    }
    return (
        <Block icon={BedDouble} title="Accommodation">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-bold text-white">{stayName(stay.variant, stay.label)}</p>
                <StatusBadge status={stay.status} />
            </div>
            <p className="text-sm text-[#d6cce3]">
                {stayDescription(stay.variant, stay.label)}
                {stay.gender ? ` · ${genderLabel(stay.gender)} block` : ''}
            </p>
            {stay.room_number ? (
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100">
                    <p className="font-bold text-emerald-300">Allotted Room: {stay.room_number}</p>
                    {stay.room_address && <p className="mt-0.5 text-emerald-200/90">{stay.room_address}</p>}
                </div>
            ) : (
                <p className="text-xs text-[#a99bbb]">Room allotment pending — you will be notified by email once allotted.</p>
            )}
            {stay.status === 'PAYMENT_DUE' && (
                <p className="text-xs text-amber-200">Pay later (contingent): your bed is confirmed; your college settles the payment with the fest team.</p>
            )}
        </Block>
    )
}

function Memberships({ memberships }) {
    if (!memberships?.length) return null
    return (
        <div className="mt-6">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
                <Users size={18} aria-hidden="true" />
                Group and contingent registrations
            </h3>
            <ul className="space-y-3">
                {memberships.map((membership) => (
                    <li
                        key={`${membership.form_id}-${membership.role}`}
                        className="flex flex-col gap-3 rounded-2xl border border-[rgba(178,83,255,0.22)] bg-[rgba(55,15,88,0.35)] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-white">
                                {membership.title || 'Registration'}
                                {membership.role === 'LEADER' ? (
                                    <Badge tone="gold">
                                        <Crown size={12} aria-hidden="true" />
                                        Leader
                                    </Badge>
                                ) : (
                                    <Badge tone="info">Member</Badge>
                                )}
                            </p>
                            <p className="text-sm text-[#a99bbb]">
                                {FORM_TYPE_LABEL[membership.form_type] || 'Registration'}
                                {membership.target_college ? ` · ${membership.target_college}` : ''}
                            </p>
                            {membership.role === 'MEMBER' && (
                                <p className="mt-1 text-xs text-[#a99bbb]">Your leader manages this registration. You only see your own pass and events here.</p>
                            )}
                        </div>
                        {membership.role === 'LEADER' && (
                            <ButtonLink href={`/portal/${encodeURIComponent(membership.form_id)}`} size="sm" className="shrink-0">
                                Open leader portal
                            </ButtonLink>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default function FestPassCard() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [aadharOpen, setAadharOpen] = useState(false)

    const load = useCallback(async () => {
        setLoading(true)
        setError('')
        const result = await api.get('/fest/me')
        if (result.ok) setData(result.data)
        else if (result.code !== 'PASSWORD_CHANGE_REQUIRED') setError(result.message)
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    const entitlement = data?.entitlement
    const pass = entitlement?.pass || null
    const stay = entitlement?.accommodation || null
    const unpaid = (data?.orders || []).find(
        (order) => order.channel === 'WEBSITE' && order.status === 'PENDING_PAYMENT' && (order.payment_review_id || Date.parse(order.hold_expires_at || '') > Date.now())
    )

    return (
        <section className={ui.panel} aria-labelledby="fest-pass-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="fest-pass-title" className={ui.sectionTitle} style={{ margin: 0 }}>
                    My Fest Pass
                </h2>
                {!loading && !error && (
                    <Button variant="ghost" size="sm" onClick={load}>
                        Refresh
                    </Button>
                )}
            </div>

            {loading ? (
                <p role="status" className="flex items-center gap-2 text-sm text-[#a99bbb]">
                    <Spinner />
                    Loading your pass…
                </p>
            ) : error ? (
                <Alert tone="danger" action={<Button variant="secondary" size="sm" onClick={load}>Try again</Button>}>
                    {error}
                </Alert>
            ) : (
                <>
                    {unpaid?.payment_review_id ? (
                        <ReviewNotice paymentId={unpaid.payment_review_id} className="mb-4">
                            We received your payment details for booking {unpaid.order_id}. The Anwesha team is verifying them with Razorpay.
                        </ReviewNotice>
                    ) : unpaid ? (
                        <Alert
                            tone="warning"
                            className="mb-4"
                            action={
                                <ButtonLink href="/anweshapass#passes" size="sm">
                                    Complete payment
                                </ButtonLink>
                            }
                        >
                            You have an unpaid checkout ({unpaid.order_id}). Complete it before the hold expires.
                        </Alert>
                    ) : null}
                    <div className="grid gap-4 md:grid-cols-2">
                        <PassBlock pass={pass} source={entitlement?.source} />
                        <StayBlock stay={stay} hasPass={Boolean(pass && ['ACTIVE', 'PAYMENT_DUE'].includes(pass.status))} />
                    </div>

                    <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[rgba(178,83,255,0.22)] bg-[rgba(55,15,88,0.35)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="flex items-center gap-2 text-sm text-[#d6cce3]">
                            {data?.profile?.aadhar_uploaded ? (
                                <CheckCircle2 size={18} className="text-emerald-300" aria-hidden="true" />
                            ) : (
                                <FileText size={18} className="text-[#efc867]" aria-hidden="true" />
                            )}
                            Aadhaar card: {data?.profile?.aadhar_uploaded ? 'uploaded' : 'not uploaded'}
                        </p>
                        {!data?.profile?.aadhar_uploaded && data?.profile?.id_card_status !== 'VERIFIED' && (
                            <Button variant="secondary" size="sm" onClick={() => setAadharOpen(true)}>
                                Upload Aadhaar
                            </Button>
                        )}
                    </div>

                    <Memberships memberships={data?.memberships} />
                </>
            )}

            <AadharUploadModal
                open={aadharOpen}
                onClose={() => setAadharOpen(false)}
                onUploaded={() => {
                    setAadharOpen(false)
                    toast.success('Aadhaar card uploaded.')
                    load()
                }}
            />
        </section>
    )
}
