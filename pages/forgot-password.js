import Head from 'next/head'
import ForgotPassword from '../components/UserRegister-Login/forgot-password'

export default function ForgotPasswordPage() {
    return (
        <>
            <Head>
                <title>Forgot Password - Anwesha</title>
                <meta name="description" content="Reset your Anwesha account password" />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>
            <ForgotPassword />
        </>
    )
}
