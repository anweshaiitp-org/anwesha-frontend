import Head from 'next/head'
import UserLoginForm from '../components/UserRegister-Login/login'

export default function userLogin() {
    return (
        <>
            <Head>
                <title>User Login - Anwesha 2027</title>
                <meta name="description" content="Sign in to Anwesha 2027 — IIT Patna's annual socio-cultural festival." />
                <link rel="icon" href="/logo_no_bg.svg" />
            </Head>
            <UserLoginForm />
        </>
    )
}
