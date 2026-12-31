import '../styles/globals.css'
import Head from 'next/head'
import { Analytics } from '@vercel/analytics/react'
import Script from 'next/script'
import dynamic from 'next/dynamic'
import { AuthProvider, PrivateRoute } from '../components/authContext'
import { AuthUserProvider } from '../lib/multicity/context/AuthUserContext'
import { useRouter } from 'next/router'
import styles from '../styles/comingsoon.module.css'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import RegisterPage from './multicity/multicityRegistration/RegisterPage'
import Step1EmailPassword from './multicity/multicityRegistration/Step1Email'
import Step2Personal from './multicity/multicityRegistration/Step2Personal'
import Step3College from './multicity/multicityRegistration/Step3College'
import Step4Preview from './multicity/multicityRegistration/Step4Preview'
import Step5Success from './multicity/multicityRegistration/Step5Success'
// const Navbar = dynamic(() => import('../components/Navbar/Navbar'), {
//     ssr: false,
// })
import Navbar from '../components/Navbar-temp'
// import Navbar from '../components/Navbar/Navbar'

import Footer from '../components/Footer/Footer.js'
import { OG_IMAGE, SITE_URL, absoluteUrl, isHiddenPage } from '../lib/site'

const poppins = { className: 'font-poppins' }
const SITE_TITLE = 'Anwesha 2027 | IIT Patna - Annual Socio-Cultural Festival'
const GOOGLE_ANALYTICS_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS
const SITE_DESCRIPTION =
    "Official cultural fest of IIT Patna - Anwesha 2027. East India's premier annual cultural extravaganza featuring Pronites, star concerts, cultural competitions, workshops, and exhibitions."
function MyApp({ Component, pageProps }) {
    const router = useRouter()
    // const showHeader = router.pathname === '/ca-register' || '/ca-login' ? false : true;
    let showHeader = true
    const hidden = isHiddenPage(router.pathname)
    // Pages without parameters have one official address. The others say theirs themselves.
    const ownUrl = !hidden && !router.pathname.includes('[') ? absoluteUrl(router.pathname) : ''
    // if (
    //     router.pathname === '/ca-login' ||
    //     router.pathname === '/userLogin' ||
    //     router.pathname === '/userRegister'
    // ) {
    //     showHeader = false
    // }
    return (
        <main className={poppins.className} style={{ background: 'black' }}>
            <Head>
                <title>Anwesha 2027 | IIT Patna</title>
                <link rel="icon" href="/logo_no_bg.svg" />
                <meta name="description" content={SITE_DESCRIPTION} />
                <meta
                    name="robots"
                    content={
                        hidden
                            ? 'noindex, follow'
                            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
                    }
                />
                {ownUrl && <link rel="canonical" href={ownUrl} key="canonical" />}
                <meta property="og:site_name" content="Anwesha 2027 | IIT Patna" key="og:site_name" />
                <meta property="og:type" content="website" key="og:type" />
                <meta property="og:url" content={ownUrl || SITE_URL} key="og:url" />
                <meta property="og:title" content={SITE_TITLE} key="og:title" />
                <meta property="og:description" content={SITE_DESCRIPTION} key="og:description" />
                <meta property="og:image" content={OG_IMAGE} key="og:image" />
                <meta property="og:image:alt" content="Anwesha 2027, IIT Patna" key="og:image:alt" />
                <meta property="og:locale" content="en_IN" key="og:locale" />
                <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
                <meta name="twitter:site" content="@anweshaiitp" key="twitter:site" />
                <meta name="twitter:creator" content="@anweshaiitp" key="twitter:creator" />
                <meta name="twitter:title" content={SITE_TITLE} key="twitter:title" />
                <meta name="twitter:description" content={SITE_DESCRIPTION} key="twitter:description" />
                <meta name="twitter:image" content={OG_IMAGE} key="twitter:image" />
            </Head>
            <AuthUserProvider>
                {/* style={{ background: 'linear-gradient(169deg, #81D9FF -5.25%, #D4F2FF 111.03%)' }} */}

                {GOOGLE_ANALYTICS_ID && (
                    <>
                        <Script
                            strategy="lazyOnload"
                            src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}`}
                        />
                        <Script strategy="lazyOnload" id="google-analytics">
                            {`

          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('config', ${JSON.stringify(GOOGLE_ANALYTICS_ID)});
        `}
                        </Script>
                    </>
                )}
                <AuthProvider>
                    {showHeader && <Navbar />}
                    {/* {showHeader && <div style={{height: '30%'}}/>} */}
                    <div className={styles.main_component}>
                        <PrivateRoute>
                            <Component {...pageProps} />
                            <Analytics />
                        </PrivateRoute>
                    </div>
                    {/* The map and gallery fill the screen, so they have no footer */}
                    {!['/map', '/gallery'].includes(router.pathname) && <Footer />}

                    <ToastContainer
                        position="top-right"
                        autoClose={3000}
                        hideProgressBar={false}
                        newestOnTop
                        closeOnClick
                        rtl={false}
                        pauseOnFocusLoss
                        draggable
                        pauseOnHover
                        theme="light"
                    />

                    {/* <RegisterPage />
                    <Step1EmailPassword />
                    <Step2Personal />
                    <Step3College />
                    <Step4Preview />
                    <Step5Success /> */}
                </AuthProvider>
            </AuthUserProvider>
        </main>
    )
}

export default MyApp
