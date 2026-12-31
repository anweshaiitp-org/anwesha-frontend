import Head from 'next/head'
import ForgotPassword from '../components/UserRegister-Login/forgot-password'

export default function PasswordResetPage() {
    return (
        <>
            <Head>
                <title>Password Reset - Anwesha</title>
                <meta name="description" content="Reset your Anwesha account password" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>
            <ForgotPassword />
        </>
    )
}
