const POSTER_CYCLE = [
    'syngphony-battle',
    'ink-surrealism',
    'verve-runway',
    'heelturn-dance',
    'noir-cine-lab',
    'kinetic-type-lab',
    'campus-parliament',
    'shader-sculpture',
]

// For events that match no theme: artwork that doesn’t claim a subject.
const PLAIN_POSTERS = ['shader-sculpture', 'ink-surrealism']

export function resolvePosterId(title = '', index = 0) {
    const t = String(title).toLowerCase()
    if (/syng|\bsing(ing|er)?\b|music|band|song|ekal|vocal|\brap\b|\bdj\b|concert/.test(t)) return 'syngphony-battle'
    if (/verve|fashion|couture|mr|ms|runway/.test(t)) return 'verve-runway'
    if (/heel|dance|step|natya|choreo/.test(t)) return 'heelturn-dance'
    if (/film|cine|reel|photo|camera|video/.test(t)) return 'noir-cine-lab'
    if (/type|design|ui|art|mural|ink|sketch|paint|darpan/.test(t)) return 'ink-surrealism'
    if (/debate|parakh|literary|quiz|mun|parliament|poetry|word/.test(t)) return 'campus-parliament'
    if (/workshop|atelier|lab|typography/.test(t)) return 'kinetic-type-lab'
    if (/tech|code|shader|hack|robo|game|esport|anime/.test(t)) return 'shader-sculpture'
    return PLAIN_POSTERS[index % PLAIN_POSTERS.length]
}

export function EventPosterArt({ eventId, title, index = 0 }) {
    const resolved = eventId && POSTER_CYCLE.includes(eventId) ? eventId : resolvePosterId(title, index)

    switch (resolved) {
        case 'syngphony-battle':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <defs>
                        <linearGradient id="band-bg" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#14213D" />
                            <stop offset="55%" stopColor="#1F4FD8" />
                            <stop offset="100%" stopColor="#1F4FD8" />
                        </linearGradient>
                    </defs>
                    <rect width="220" height="240" fill="url(#band-bg)" />
                    <g opacity="0.9">
                        <circle cx="34" cy="40" r="18" fill="#FFC3AE" />
                        <circle cx="34" cy="40" r="9" fill="#FF6B4A" />
                        <circle cx="192" cy="44" r="15" fill="#1FA67A" />
                        <circle cx="192" cy="44" r="7" fill="#FFC3AE" />
                        <path d="M0 210 Q55 168 110 210 T220 210 V240 H0 Z" fill="#172A4D" />
                        <path d="M22 222 C36 188 70 188 84 222 Z" fill="#FFC3AE" />
                        <path d="M138 224 C156 186 188 186 204 224 Z" fill="#1FA67A" />
                        <path d="M74 232 C94 196 126 196 146 232 Z" fill="#4F7BF0" />
                    </g>
                    <g
                    >
                        <circle cx="110" cy="105" r="72" fill="none" stroke="#FFC3AE" strokeWidth="2.5" strokeDasharray="8 6" />
                        <circle cx="110" cy="105" r="92" fill="none" stroke="#8FD9C0" strokeWidth="1.8" strokeDasharray="4 8" />
                    </g>
                    <circle cx="148" cy="152" r="24" fill="#F7F3EA" stroke="#14213D" strokeWidth="2.5" />
                    <circle cx="148" cy="152" r="14" fill="#FF6B4A" stroke="#FFC3AE" strokeWidth="2" />
                    <ellipse cx="176" cy="126" rx="18" ry="5" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                    <line x1="176" y1="126" x2="176" y2="178" stroke="#F7F3EA" strokeWidth="2.5" />
                    <g>
                        <path d="M62 66 C48 44 82 26 102 42 C118 52 114 78 96 86 C76 92 52 84 62 66Z" fill="#14213D" />
                        <circle cx="84" cy="64" r="13" fill="#F4C79B" stroke="#14213D" strokeWidth="2" />
                        <path d="M66 84 L106 84 L112 132 L62 132 Z" fill="#2B5CE6" stroke="#14213D" strokeWidth="2" />
                        <path d="M66 130 L86 130 L74 188 L56 184 Z" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                        <path d="M86 130 L108 130 L120 186 L100 188 Z" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                        <g transform="rotate(-24 96 118)">
                            <rect x="64" y="114" width="90" height="7" rx="3" fill="#F7F3EA" stroke="#14213D" strokeWidth="1.5" />
                            <path d="M46 104 C62 94 78 106 72 124 C66 138 42 138 38 122 Z" fill="#1FA67A" stroke="#14213D" strokeWidth="2" />
                            <circle cx="56" cy="117" r="5" fill="#FF6B4A" />
                            <rect x="148" y="110" width="16" height="14" rx="2" fill="#FF6B4A" stroke="#14213D" strokeWidth="1.5" />
                        </g>
                    </g>
                    <text
                        x="166"
                        y="84"
                        fontSize="24"
                        fill="#FFC3AE"
                        fontWeight="bold"
                    >
                        ♪
                    </text>
                    <text
                        x="30"
                        y="96"
                        fontSize="20"
                        fill="#8FD9C0"
                        fontWeight="bold"
                    >
                        ♫
                    </text>
                </svg>
            )

        case 'ink-surrealism':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#1C7C54" />
                    <rect x="8" y="8" width="204" height="224" fill="none" stroke="#FFC3AE" strokeWidth="4" />
                    <rect x="14" y="14" width="192" height="212" fill="none" stroke="#FF6B4A" strokeWidth="2" strokeDasharray="6 4" />
                    <path d="M98 226 C100 170 86 120 110 72 C134 120 120 170 122 226 Z" fill="#6E3B2E" stroke="#14213D" strokeWidth="2" />
                    <g fill="none" stroke="#FFC3AE" strokeWidth="4" strokeLinecap="round">
                        <path d="M108 128 C72 110 46 88 38 60" />
                        <path d="M112 128 C148 110 174 88 182 60" />
                        <path d="M108 164 C74 150 48 134 32 116" />
                        <path d="M112 164 C146 150 172 134 188 116" />
                    </g>
                    <g
                    >
                        <circle cx="110" cy="54" r="20" fill="#4F7BF0" stroke="#14213D" strokeWidth="2" />
                        <circle cx="110" cy="54" r="10" fill="#FFC3AE" />
                        <circle cx="52" cy="58" r="15" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                        <circle cx="52" cy="58" r="7" fill="#FF6B4A" />
                        <circle cx="168" cy="58" r="15" fill="#FF6B4A" stroke="#14213D" strokeWidth="2" />
                        <circle cx="168" cy="58" r="7" fill="#F7F3EA" />
                        <circle cx="42" cy="112" r="12" fill="#4F7BF0" stroke="#14213D" strokeWidth="1.8" />
                        <circle cx="178" cy="112" r="12" fill="#FFC3AE" stroke="#14213D" strokeWidth="1.8" />
                    </g>
                    <g>
                        <path d="M36 218 L40 190 L58 186 L68 172 L76 174 L68 194 L72 218 L64 218 L62 200 L48 202 L44 218 Z" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                        <path d="M184 218 L180 190 L162 186 L152 172 L144 174 L152 194 L148 218 L156 218 L158 200 L172 202 L176 218 Z" fill="#FFC3AE" stroke="#14213D" strokeWidth="2" />
                    </g>
                    <g
                    >
                        <line x1="126" y1="138" x2="212" y2="96" stroke="#14213D" strokeWidth="10" strokeLinecap="round" />
                        <line x1="126" y1="138" x2="212" y2="96" stroke="#FF6B4A" strokeWidth="6" strokeLinecap="round" />
                        <path d="M110 144 C116 134 128 130 132 140 C128 148 118 150 110 144Z" fill="#FFC3AE" stroke="#14213D" strokeWidth="1.5" />
                    </g>
                    <circle
                        cx="112"
                        cy="154"
                        r="4.5"
                        fill="#FFC3AE"
                    />
                </svg>
            )

        case 'verve-runway':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <defs>
                        <linearGradient id="couture-bg" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#14213D" />
                            <stop offset="50%" stopColor="#1F4FD8" />
                            <stop offset="100%" stopColor="#FF6B4A" />
                        </linearGradient>
                    </defs>
                    <rect width="220" height="240" fill="url(#couture-bg)" />
                    <path d="M36 240 V110 A74 74 0 0 1 184 110 V240" fill="#14213D" stroke="#FFC3AE" strokeWidth="4" />
                    <polygon
                        points="110,16 58,240 162,240"
                        fill="#FFC3AE"
                        opacity="0.24"
                    />
                    <circle cx="110" cy="84" r="34" fill="#FFC3AE" opacity="0.92" />
                    <circle cx="110" cy="84" r="24" fill="#4F7BF0" />
                    <circle cx="110" cy="78" r="11" fill="#F4C79B" />
                    <path d="M98 72 C102 58 118 58 122 72" fill="#14213D" />
                    <path d="M94 94 L126 94 L118 134 L102 134 Z" fill="#F7F3EA" stroke="#14213D" strokeWidth="1.5" />
                    <path d="M102 132 L118 132 L166 238 L54 238 Z" fill="#FF6B4A" stroke="#FFC3AE" strokeWidth="2.5" />
                    <path d="M104 134 C90 168 80 198 68 238" fill="none" stroke="#FFC3AE" strokeWidth="2.5" />
                    <path d="M116 134 C132 168 142 198 152 238" fill="none" stroke="#FFC3AE" strokeWidth="2.5" />
                    <circle cx="48" cy="148" r="4" fill="#F7F3EA" />
                    <circle cx="176" cy="128" r="5" fill="#FFC3AE" />
                    <circle cx="62" cy="52" r="3.5" fill="#8FD9C0" />
                </svg>
            )

        case 'heelturn-dance':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#FF6B4A" />
                    <g
                    >
                        <circle cx="110" cy="104" r="76" fill="#FFC3AE" />
                        <circle cx="110" cy="104" r="62" fill="#4F7BF0" stroke="#14213D" strokeWidth="2" strokeDasharray="10 6" />
                        <circle cx="110" cy="104" r="42" fill="#1FA67A" />
                    </g>
                    <g transform="translate(0, 8)">
                        <circle cx="114" cy="60" r="12" fill="#14213D" />
                        <path d="M114 74 C90 74 72 58 58 46" fill="none" stroke="#14213D" strokeWidth="9" strokeLinecap="round" />
                        <path d="M114 74 C138 78 158 64 172 48" fill="none" stroke="#14213D" strokeWidth="9" strokeLinecap="round" />
                        <path d="M104 78 L124 78 L138 148 L72 152 Z" fill="#14213D" stroke="#FFC3AE" strokeWidth="2.5" />
                        <path d="M84 128 C64 156 54 184 96 196 C138 206 168 182 146 138 Z" fill="#F7F3EA" stroke="#14213D" strokeWidth="2.5" />
                        <path d="M98 190 L86 226" stroke="#14213D" strokeWidth="9" strokeLinecap="round" />
                        <path d="M128 190 L146 222" stroke="#14213D" strokeWidth="9" strokeLinecap="round" />
                    </g>
                </svg>
            )

        case 'noir-cine-lab':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#10253A" />
                    <rect x="0" y="0" width="22" height="240" fill="#14213D" />
                    <rect x="198" y="0" width="22" height="240" fill="#14213D" />
                    {[16, 52, 88, 124, 160, 196].map((y) => (
                        <g key={y}>
                            <rect x="6" y={y} width="10" height="16" rx="2" fill="#FFC3AE" opacity="0.85" />
                            <rect x="204" y={y} width="10" height="16" rx="2" fill="#FFC3AE" opacity="0.85" />
                        </g>
                    ))}
                    <polygon
                        points="110,126 30,22 190,22"
                        fill="#FFC3AE"
                        opacity="0.24"
                    />
                    <g
                    >
                        <circle cx="80" cy="104" r="32" fill="#FF6B4A" stroke="#14213D" strokeWidth="3" />
                        <circle cx="80" cy="86" r="6" fill="#14213D" />
                        <circle cx="80" cy="122" r="6" fill="#14213D" />
                        <circle cx="62" cy="104" r="6" fill="#14213D" />
                        <circle cx="98" cy="104" r="6" fill="#14213D" />
                    </g>
                    <g
                    >
                        <circle cx="142" cy="112" r="26" fill="#1FA67A" stroke="#14213D" strokeWidth="3" />
                        <circle cx="142" cy="96" r="5" fill="#14213D" />
                        <circle cx="142" cy="128" r="5" fill="#14213D" />
                        <circle cx="126" cy="112" r="5" fill="#14213D" />
                        <circle cx="158" cy="112" r="5" fill="#14213D" />
                    </g>
                    <rect x="64" y="138" width="92" height="58" rx="8" fill="#F7F3EA" stroke="#14213D" strokeWidth="3" />
                    <circle cx="110" cy="167" r="18" fill="#14213D" stroke="#FFC3AE" strokeWidth="4" />
                    <circle cx="110" cy="167" r="8" fill="#4F7BF0" />
                    <rect x="130" y="148" width="16" height="9" rx="2" fill="#FF6B4A" />
                </svg>
            )

        case 'kinetic-type-lab':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#FFC3AE" />
                    <rect x="14" y="14" width="192" height="212" fill="#14213D" />
                    <rect x="26" y="28" width="84" height="84" fill="#FF6B4A" />
                    <circle
                        cx="154"
                        cy="70"
                        r="38"
                        fill="#1FA67A"
                    />
                    <text x="42" y="96" fontSize="68" fontWeight="800" fill="#F7F3EA" fontFamily="Fraunces, Georgia, serif">
                        A
                    </text>
                    <text x="128" y="92" fontSize="56" fontWeight="800" fill="#14213D" fontFamily="Bricolage Grotesque, sans-serif">
                        &amp;
                    </text>
                    <rect x="26" y="128" width="168" height="36" fill="#4F7BF0" />
                    <text x="38" y="154" fontSize="24" fontWeight="800" fill="#F7F3EA" letterSpacing="4" fontFamily="IBM Plex Mono, monospace">
                        TYPE LAB
                    </text>
                    <rect x="26" y="176" width="110" height="36" fill="#FFC3AE" />
                    <text x="38" y="201" fontSize="20" fontWeight="800" fill="#14213D" fontFamily="Fraunces, Georgia, serif">
                        2027
                    </text>
                    <circle cx="170" cy="194" r="18" fill="#5C8DFF" />
                </svg>
            )

        case 'campus-parliament':
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#173D4A" />
                    <circle cx="110" cy="78" r="56" fill="#FFC3AE" />
                    <path d="M24 220 V118 A86 86 0 0 1 196 118 V220 Z" fill="#14213D" />
                    <path d="M38 190 C38 148 76 130 92 146 C100 154 94 176 80 184 L84 220 H38 Z" fill="#4F7BF0" />
                    <path d="M182 190 C182 148 144 130 128 146 C120 154 126 176 140 184 L136 220 H182 Z" fill="#1FA67A" />
                    <g
                    >
                        <circle cx="110" cy="82" r="24" fill="#F7F3EA" stroke="#14213D" strokeWidth="2.5" />
                        <path d="M98 102 L110 116 L116 102 Z" fill="#F7F3EA" />
                        <circle cx="102" cy="82" r="3" fill="#FF6B4A" />
                        <circle cx="110" cy="82" r="3" fill="#FFC3AE" />
                        <circle cx="118" cy="82" r="3" fill="#1FA67A" />
                    </g>
                    <rect x="20" y="216" width="180" height="16" fill="#FFC3AE" />
                </svg>
            )

        default:
            return (
                <svg viewBox="0 0 220 240" className="h-full w-full" aria-hidden="true">
                    <rect width="220" height="240" fill="#111A42" />
                    <g
                    >
                        <rect x="44" y="52" width="132" height="132" fill="none" stroke="#5C8DFF" strokeWidth="3.5" />
                        <rect x="44" y="52" width="132" height="132" fill="none" stroke="#4F7BF0" strokeWidth="3" transform="rotate(30 110 118)" />
                        <rect x="44" y="52" width="132" height="132" fill="none" stroke="#FFC3AE" strokeWidth="2.5" transform="rotate(60 110 118)" />
                    </g>
                    <circle
                        cx="110"
                        cy="118"
                        r="34"
                        fill="#1FA67A"
                    />
                    <circle cx="110" cy="118" r="18" fill="#F7F3EA" />
                    <circle cx="110" cy="118" r="8" fill="#FF6B4A" />
                </svg>
            )
    }
}
