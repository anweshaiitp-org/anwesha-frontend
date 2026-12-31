import { useState } from 'react'

export function AvatarArtwork({ preset = 'bird', customUrl = null, size = 92, alt = 'Participant profile portrait' }) {
    const [imgFailed, setImgFailed] = useState(false)

    if (customUrl && !imgFailed) {
        return (
            <img
                src={customUrl}
                alt={alt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                style={{ width: size, height: size }}
                className="rounded-lg object-cover object-center"
            />
        )
    }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 120 120"
            fill="none"
            aria-label={`Illustrated ${preset} avatar`}
            className="rounded-lg"
        >
            {preset === 'bird' && (
                <>
                    <rect width="120" height="120" fill="#14213D" />
                    <circle cx="84" cy="30" r="22" fill="#FF6B4A" />
                    <path d="M12 96C34 86 58 76 108 62" stroke="#F7F3EA" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
                    <path d="M36 86C29 79 25 71 29 66C36 69 40 77 36 86Z" fill="#25C192" />
                    <path d="M80 69C88 64 95 66 98 73C90 76 83 74 80 69Z" fill="#25C192" />
                    <path d="M62 72C49 72 41 62 43 49C45 38 55 31 66 32C71 33 74 37 73 43L62 72Z" fill="#F7F3EA" />
                    <path d="M56 71C48 67 44 58 48 49C53 47 62 49 65 56C66 64 62 70 56 71Z" fill="#140F0B" />
                    <path d="M46 57L24 96L37 99L54 67Z" fill="#F7F3EA" />
                    <path d="M69 36L93 30L73 43Z" fill="#FFC3AE" />
                    <circle cx="65" cy="39" r="2.4" fill="#140F0B" />
                    <circle cx="65.6" cy="39" r="1" fill="#F7F3EA" />
                </>
            )}
            {preset === 'moth' && (
                <>
                    <rect width="120" height="120" fill="#171C2B" />
                    <circle cx="60" cy="24" r="10" fill="#FFC3AE" />
                    <path d="M60 56C44 36 22 38 20 56C18 72 34 78 54 66" fill="#EE5696" />
                    <path d="M60 56C76 36 98 38 100 56C102 72 86 78 66 66" fill="#EE5696" />
                    <path d="M56 64C42 74 34 86 42 96C50 100 58 88 60 72" fill="#FF6B4A" />
                    <path d="M64 64C78 74 86 86 78 96C70 100 62 88 60 72" fill="#FF6B4A" />
                    <rect x="57" y="42" width="6" height="34" rx="3" fill="#F7F3EA" />
                </>
            )}
            {preset === 'lantern' && (
                <>
                    <rect width="120" height="120" fill="#241918" />
                    <circle cx="60" cy="52" r="34" fill="#FFC3AE" opacity="0.24" />
                    <rect x="57" y="64" width="6" height="44" fill="#F7F3EA" opacity="0.85" />
                    <path d="M46 64L51 44H69L74 64H46Z" fill="#F7F3EA" />
                    <circle cx="60" cy="54" r="5" fill="#FF6B4A" />
                    <path d="M47 44C52 34 68 34 73 44" fill="#FFC3AE" />
                </>
            )}
            {preset === 'iris' && (
                <>
                    <rect width="120" height="120" fill="#13221F" />
                    <path d="M14 60C28 36 44 28 60 28C76 28 92 36 106 60C92 84 76 92 60 92C44 92 28 84 14 60Z" fill="#F7F3EA" />
                    <circle cx="60" cy="60" r="19" fill="#25C192" />
                    <circle cx="60" cy="60" r="9" fill="#140F0B" />
                    <circle cx="55" cy="54" r="3" fill="#F7F3EA" />
                </>
            )}
        </svg>
    )
}
