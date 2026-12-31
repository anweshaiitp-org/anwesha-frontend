import { useCallback, useContext, useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { AuthContext } from '../../components/authContext'
import RegistrationForm from '../../components/Fest/RegistrationForm'
import { api, hasValidStoredToken, loginUrl } from '../../lib/api'

const LOADING = { status: 'loading', type: null, form: null, info: null }

const typeOf = (form) => {
    if (form.form_type === 'GROUP') return 'group'
    if (form.form_type === 'CONTINGENT') return form.has_leader ? 'member' : 'leader'
    return 'event'
}

const statusOf = (form, info) => {
    if (form.is_full || info?.spots_left <= 0) return 'full'
    return form.is_accepting && info?.form.is_open !== false ? 'open' : 'closed'
}

const failed = (result) => ({ ...LOADING, status: result.status === 404 ? 'missing' : 'failed' })

/** What the page shows for one link. Both requests start together, because most links are for groups and contingents. */
async function loadForm(formId, signal) {
    const id = encodeURIComponent(formId)
    const [details, info] = await Promise.all([
        api.get(`/forms/${id}`, { auth: false, signal }),
        api.get(`/fest/forms/${id}/member-info`, { auth: false, signal }),
    ])
    if (!details.ok) return failed(details)
    const form = details.data.form
    const type = typeOf(form)
    if (type === 'event') return { status: statusOf(form), type, form, info: null }
    if (!info.ok) return failed(info)
    return { status: statusOf(form, info.data), type, form, info: info.data }
}

const leadsForm = async (formId, signal) => {
    const me = await api.get('/fest/me', { signal })
    return Boolean(me.ok && me.data.memberships?.some((entry) => entry.form_id === formId && entry.role === 'LEADER'))
}

export default function RegistrationFormPage() {
    const router = useRouter()
    const auth = useContext(AuthContext)
    const formId = typeof router.query.formId === 'string' ? router.query.formId : ''
    const coupon = typeof router.query.coupon === 'string' ? router.query.coupon : ''
    const portalPath = `/portal/${encodeURIComponent(formId)}${coupon ? `?coupon=${encodeURIComponent(coupon)}` : ''}`
    const [page, setPage] = useState(LOADING)
    const [attempt, setAttempt] = useState(0)
    const { replace } = router

    useEffect(() => {
        if (!formId) return undefined
        // A slow answer for an earlier link or try must not replace the newer one
        const request = new AbortController()
        const load = async () => {
            setPage(LOADING)
            const next = await loadForm(formId, request.signal)
            if (request.signal.aborted) return
            if (next.type === 'member' && hasValidStoredToken() && (await leadsForm(formId, request.signal))) {
                if (!request.signal.aborted) replace(portalPath)
                return
            }
            if (!request.signal.aborted) setPage(next)
        }
        load()
        return () => request.abort()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the router changes on every render
    }, [formId, attempt])

    const changeType = useCallback((type) => setPage((current) => ({ ...current, type })), [])
    const shut = useCallback((status) => setPage((current) => ({ ...current, status })), [])

    return (
        <>
            <Head>
                <title>{`${page.form?.title || 'Registration'}`}</title>
                <meta name="description" content="Event and contingent registration" key="description" />
                <meta name="robots" content="noindex" />
            </Head>
            <RegistrationForm
                key={formId}
                {...page}
                leaderHref={auth?.isAuth ? portalPath : loginUrl(portalPath)}
                onType={changeType}
                onShut={shut}
                onRetry={() => setAttempt((count) => count + 1)}
            />
        </>
    )
}
