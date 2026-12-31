import React, { useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import RegisterForm from '../components/home27/RegisterForm'
import { captureReferral } from '../lib/referral'
import { isGmail, PERSONAL_EMAIL_MESSAGE } from '../lib/personalEmail'

const host = process.env.NEXT_PUBLIC_HOST || '/api/backend'

export default function UserRegisterPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [referralCode, setReferralCode] = useState('')

    useEffect(() => {
        if (!router.isReady) return
        const code = captureReferral(router.query)
        if (code) setReferralCode((current) => current || code)
    }, [router.isReady, router.query])

    const handleRegister = async (values) => {
        const {
            name,
            userType,
            college,
            email,
            phone,
            dob,
            gender,
            password,
            confirmPassword,
            referralCode: refCode,
        } = values

        if (name.length < 5) {
            toast.warning('Username is too short', { position: 'top-right', theme: 'light' })
            return
        }
        if (!gender) {
            toast.warning('Please select your gender', { position: 'top-right', theme: 'light' })
            return
        }
        if (password !== confirmPassword) {
            toast.warning('Passwords do not match', { position: 'top-right', theme: 'light' })
            return
        }
        if (!isGmail(email)) {
            toast.warning(PERSONAL_EMAIL_MESSAGE, { position: 'top-right', theme: 'light' })
            return
        }
        if (phone.match(/^[0-9]{10}$/) == null) {
            toast.warning('Please provide a valid 10-digit phone number', {
                position: 'top-right',
                theme: 'light',
            })
            return
        }

        const body = {
            phone_number: phone,
            full_name: name,
            email_id: email.toLowerCase(),
            password,
            college_name: userType === 'iitp_student' ? 'IIT Patna' : college,
            gender,
            dob,
            user_type: userType,
            referral_code: refCode || undefined,
        }

        try {
            setLoading(true)
            const response = await fetch(`${host}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })

            const data = await response.json().catch(() => ({}))
            setLoading(false)

            if (response.status === 201 || response.status === 200) {
                toast.success('Verify your email to complete registration! Redirecting...', {
                    position: 'top-right',
                    autoClose: 2000,
                    theme: 'light',
                })
                router.push(
                    { pathname: '/send-verification', query: { email: body.email_id } },
                    '/send-verification'
                )
            } else if (response.status === 409 && data.message?.includes('not verified')) {
                toast.info('Account exists but is unverified. Redirecting...', {
                    position: 'top-right',
                    autoClose: 3000,
                    theme: 'light',
                })
                router.push(
                    { pathname: '/send-verification', query: { email: body.email_id } },
                    '/send-verification'
                )
            } else {
                toast.error(data.message || 'Registration failed. Please try again.', {
                    position: 'top-right',
                    autoClose: 5000,
                    theme: 'light',
                })
            }
        } catch (err) {
            setLoading(false)
            console.error('Registration Request Error:', err)
            toast.error('Unable to register. Check your internet connection.', {
                position: 'top-right',
                autoClose: 3000,
                theme: 'light',
            })
        }
    }

    return (
        <>
            <Head>
                <title>User Register - Anwesha 2027</title>
                <meta name="description" content="Create your Anwesha 2027 account — IIT Patna." />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>
            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                theme="light"
            />
            <RegisterForm
                onSubmit={handleRegister}
                loading={loading}
                initialReferralCode={referralCode}
            />
        </>
    )
}
