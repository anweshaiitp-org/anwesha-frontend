import React, { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../authContext'
import {
    GOOGLE_CLIENT_ID,
    ensureGoogleInitialized,
    setOverrideGoogleHandler,
} from '../../lib/googleAuth'

const GoogleSignInButton = ({
    text = 'continue_with',
    onCredential,
    fromAuthPage = true,
    callbackUrl,
    disabled = false,
    className = '',
}) => {
    const auth = useContext(AuthContext)
    const containerRef = useRef(null)
    const [ready, setReady] = useState(false)
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        let cancelled = false

        const setup = async () => {
            if (!GOOGLE_CLIENT_ID) return
            const ok = await ensureGoogleInitialized()
            if (cancelled || !ok || !containerRef.current || !window.google?.accounts?.id) return

            containerRef.current.innerHTML = ''
            window.google.accounts.id.renderButton(containerRef.current, {
                type: 'standard',
                theme: 'filled_black',
                size: 'large',
                shape: 'rectangular',
                text,
                width: Math.min(360, containerRef.current.offsetWidth || 320),
                logo_alignment: 'left',
            })
            setReady(true)
        }

        setup()
        return () => {
            cancelled = true
            if (onCredential) {
                setOverrideGoogleHandler(null)
            }
        }
    }, [text])

    const handleActivate = () => {
        if (onCredential) {
            setOverrideGoogleHandler(async (credential) => {
                setOverrideGoogleHandler(null)
                setBusy(true)
                try {
                    await onCredential(credential)
                } finally {
                    setBusy(false)
                }
            })
        } else {
            setOverrideGoogleHandler(null)
        }
    }

    if (!GOOGLE_CLIENT_ID) {
        return null
    }

    return (
        <div
            className={className}
            onPointerDownCapture={handleActivate}
            onClickCapture={handleActivate}
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                width: '100%',
                opacity: disabled || busy ? 0.65 : 1,
                pointerEvents: disabled || busy ? 'none' : 'auto',
            }}
        >
            <div
                ref={containerRef}
                style={{
                    minHeight: 42,
                    display: 'flex',
                    justifyContent: 'center',
                    width: '100%',
                }}
            />
            {!ready && (
                <div style={{ fontSize: '0.78rem', color: '#c3b5cd', marginTop: 6 }}>
                    Loading Google Sign-In...
                </div>
            )}
        </div>
    )
}

export default GoogleSignInButton
