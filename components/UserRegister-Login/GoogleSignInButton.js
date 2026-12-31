import React, { useContext, useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { AuthContext } from '../authContext'
import {
    GOOGLE_CLIENT_ID,
    ensureGoogleInitialized,
    setOverrideGoogleHandler,
} from '../../lib/googleAuth'

// Google draws its button at most 400px wide and 40px tall
const GOOGLE_MAX_WIDTH = 400
const GOOGLE_HEIGHT = 40

/**
 * Google's own sign-in button. Pass children (and faceClassName) to show the site's design
 * instead: Google's button then lies invisibly over it and still receives the click.
 */
const GoogleSignInButton = ({
    text = 'continue_with',
    onCredential,
    fromAuthPage = true,
    callbackUrl,
    disabled = false,
    className = '',
    loadingColor = '#c3b5cd',
    faceClassName = '',
    children,
}) => {
    const auth = useContext(AuthContext)
    const containerRef = useRef(null)
    const [ready, setReady] = useState(false)
    const [busy, setBusy] = useState(false)
    const faceRef = useRef(null)
    const hasFace = Boolean(children)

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
                width: hasFace
                    ? Math.min(GOOGLE_MAX_WIDTH, faceRef.current?.offsetWidth || 320)
                    : Math.min(360, containerRef.current.offsetWidth || 320),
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
    }, [text, hasFace])

    // Stretch the invisible button so every part of the visible one can be clicked
    useEffect(() => {
        const face = faceRef.current
        const target = containerRef.current
        if (!ready || !face || !target) return undefined
        const drawn = Math.min(GOOGLE_MAX_WIDTH, face.offsetWidth)
        const fit = () => {
            target.style.width = `${drawn}px`
            target.style.transform = `translate(-50%, -50%) scale(${face.offsetWidth / drawn}, ${face.offsetHeight / GOOGLE_HEIGHT})`
        }
        fit()
        const observer = new ResizeObserver(fit)
        observer.observe(face)
        return () => observer.disconnect()
    }, [ready])

    const handleNotReady = async () => {
        if (ready || (await ensureGoogleInitialized())) return
        toast.error('Google Sign-In could not load. Check your connection and refresh the page.', {
            position: 'top-right',
            autoClose: 4000,
            theme: 'light',
        })
    }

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

    if (hasFace) {
        return (
            <div
                ref={faceRef}
                className={faceClassName}
                data-disabled={disabled || busy || undefined}
                onPointerDownCapture={handleActivate}
                onClickCapture={handleActivate}
                onClick={handleNotReady}
                style={{ position: 'relative', overflow: 'hidden' }}
            >
                {children}
                <div
                    ref={containerRef}
                    style={{ position: 'absolute', left: '50%', top: '50%', height: GOOGLE_HEIGHT, opacity: 0.001 }}
                />
            </div>
        )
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
                <div style={{ fontSize: '0.78rem', color: loadingColor, marginTop: 6 }}>
                    Loading Google Sign-In...
                </div>
            )}
        </div>
    )
}

export default GoogleSignInButton
