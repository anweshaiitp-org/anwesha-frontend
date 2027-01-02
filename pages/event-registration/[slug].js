import React, { useState, useEffect, useContext } from 'react'
import { teamEventRegistrationNew } from '../../components/Event Registration/teamEventRegistration'
import {
    TeamStayQuestion,
    useStayOffer,
} from '../../components/Event Registration/eventStay'
import { AuthContext } from '../../components/authContext'
import { useRouter } from 'next/router'
import { Plus, Users, X } from 'lucide-react'
import Head from 'next/head'
import { toast } from 'react-toastify'
import useAadharRetry from '../../components/Fest/useAadharRetry'
import { formatINR } from '../../lib/fest'
import {
    AuthButton,
    AuthField,
    AuthLayout,
    authShellStyles as shell,
} from '../../components/UserRegister-Login/AuthShell'
import Form from '../../components/ui/form'
import styles from '../../styles/account-forms.module.css'

const EventRegistration = () => {
    const data = useContext(AuthContext)
    const router = useRouter()

    const { id, name, max_team_size, min_team_size, registration_fee } =
        router.query

    const [isSubmitting, setIsSubmitting] = useState(false)
    const { run: runWithAadhar, modal: aadharModal } = useAadharRetry()
    const stayPrice = useStayOffer()
    const [withStay, setWithStay] = useState(null)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (isSubmitting) return // prevent double submission

        setIsSubmitting(true)
        try {
            // Always use the new unified registration endpoint
            await runWithAadhar(() =>
                teamEventRegistrationNew(id, teamName, memberID, router, {
                    withStay: Boolean(stayPrice && withStay),
                })
            )
        } catch (error) {
            console.error('[EventRegistration] Submit error:', error)
            toast.error('Something went wrong. Please try again.', {
                position: 'top-right',
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: 'light',
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    // Logged-out visitors are sent to login by PrivateRoute in components/authContext.js
    const ownId = data.state.user?.anwesha_id || ''
    useEffect(() => {
        const size = Math.max(1, Number(min_team_size) || 1)
        setMemberID([ownId, ...Array(size - 1).fill('')])
    }, [ownId, min_team_size])

    const [teamName, setTeamName] = useState('')
    const [memberID, setMemberID] = useState([])

    const setMember = (index, value) =>
        setMemberID((current) =>
            current.map((item, i) => (i === index ? value : item))
        )

    const eventName = name?.split('#')[0].trim() || 'Event registration'
    const fee = Number(registration_fee) || 0
    const teamSize =
        min_team_size && max_team_size
            ? Number(min_team_size) === Number(max_team_size)
                ? `Teams of ${max_team_size}.`
                : `Teams of ${min_team_size} to ${max_team_size}.`
            : ''
    const filled = [teamName.trim(), ...memberID]
    const progress = filled.filter(Boolean).length / filled.length

    return (
        <>
            <Head>
                <title>
                    {name
                        ? `${eventName} Registration - Anwesha 2027`
                        : 'Event Registration - Anwesha 2027'}
                </title>
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>
            <AuthLayout
                title={eventName}
                subtitle={[teamSize, fee > 0 && `Entry fee ${formatINR(fee)}.`]
                    .filter(Boolean)
                    .join(' ')}
                cardTitle="Register your team"
                cardSubtitle="Everyone needs an Anwesha account. Their Anwesha ID is on their profile page."
                progress={progress}
                wide
            >
                <Form className={shell.form} onSubmit={handleSubmit}>
                    <AuthField
                        id="team-name"
                        type="text"
                        name="Teams_Name"
                        label="Team name"
                        icon={Users}
                        placeholder="Eg: Pwolians"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        required
                    />

                    <fieldset className={styles.members}>
                        <legend className={shell.label}>Team members</legend>
                        <ol>
                            {memberID.map((item, index) => (
                                <li key={index}>
                                    <span aria-hidden="true">{index + 1}</span>
                                    <input
                                        type="text"
                                        name="Team_Member"
                                        className={shell.input}
                                        aria-label={
                                            index
                                                ? `Anwesha ID of member ${
                                                      index + 1
                                                  }`
                                                : 'Your Anwesha ID'
                                        }
                                        placeholder="ANW-1792162204885-D4C4"
                                        autoCapitalize="characters"
                                        autoComplete="off"
                                        spellCheck={false}
                                        value={item}
                                        readOnly={!index}
                                        onChange={(e) =>
                                            setMember(
                                                index,
                                                e.target.value
                                                    .trim()
                                                    .toUpperCase()
                                            )
                                        }
                                        required
                                        maxLength={40}
                                    />
                                    {index > 0 && index >= min_team_size && (
                                        <button
                                            type="button"
                                            aria-label={`Remove member ${
                                                index + 1
                                            }`}
                                            onClick={() =>
                                                setMemberID(
                                                    memberID.filter(
                                                        (_, i) => i !== index
                                                    )
                                                )
                                            }
                                        >
                                            <X size={18} aria-hidden="true" />
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ol>
                        {memberID.length < max_team_size && (
                            <button
                                type="button"
                                className={styles.smallButton}
                                onClick={() => setMemberID([...memberID, ''])}
                            >
                                <Plus size={17} aria-hidden="true" />
                                Add a member
                            </button>
                        )}
                    </fieldset>

                    {stayPrice && (
                        <TeamStayQuestion
                            price={stayPrice}
                            people={memberID.length}
                            fee={fee}
                            value={withStay}
                            onChange={setWithStay}
                        />
                    )}

                    <AuthButton
                        loading={isSubmitting}
                        loadingLabel="Registering"
                    >
                        Register
                    </AuthButton>
                </Form>
            </AuthLayout>
            {aadharModal}
        </>
    )
}

export default EventRegistration
