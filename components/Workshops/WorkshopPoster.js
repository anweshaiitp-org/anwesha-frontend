import { useState } from 'react'
import Image from 'next/image'
import { BarChart3, Bot, Brain, Code2, GraduationCap, ShieldCheck } from 'lucide-react'
import { safePosterUrl } from '../../lib/workshops'
import { cx } from '../Fest/ui'

// Fallback art when a workshop has no poster: an icon picked from the title, on one of a few colour themes.
const ICON_RULES = [
    { pattern: /\b(ai|ml|gen ?ai|llm|machine learning|deep learning|neural|artificial intelligence)\b/i, icon: Brain },
    { pattern: /hack|cyber|security|forensic/i, icon: ShieldCheck },
    { pattern: /robot|iot|drone|embedded|arduino|electronics/i, icon: Bot },
    { pattern: /data|analytic|statistic|power bi|tableau|excel/i, icon: BarChart3 },
    { pattern: /web|full ?stack|app|software|coding|programming|developer|cloud|blockchain/i, icon: Code2 },
]

const THEMES = [
    'bg-[radial-gradient(circle_at_18%_12%,rgba(242,226,121,0.32),transparent_45%),linear-gradient(155deg,#4c1d95_0%,#241530_55%,#120a17_100%)]',
    'bg-[radial-gradient(circle_at_85%_10%,rgba(56,189,248,0.3),transparent_45%),linear-gradient(160deg,#1e1b4b_0%,#241530_55%,#120a17_100%)]',
    'bg-[radial-gradient(circle_at_15%_88%,rgba(236,72,153,0.3),transparent_45%),linear-gradient(140deg,#581c87_0%,#241530_55%,#120a17_100%)]',
    'bg-[radial-gradient(circle_at_85%_85%,rgba(52,211,153,0.26),transparent_45%),linear-gradient(150deg,#134e4a_0%,#241530_55%,#120a17_100%)]',
    'bg-[radial-gradient(circle_at_50%_0%,rgba(251,146,60,0.3),transparent_50%),linear-gradient(170deg,#7c2d12_0%,#241530_55%,#120a17_100%)]',
]

const GRID_TEXTURE =
    'bg-[linear-gradient(rgba(242,226,121,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(242,226,121,0.05)_1px,transparent_1px)] bg-[size:28px_28px]'

const hashOf = (value) => [...String(value || '')].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)

const iconFor = (title) => ICON_RULES.find((rule) => rule.pattern.test(title || ''))?.icon || GraduationCap

function Placeholder({ title, seed, compact, showTitle }) {
    const Icon = iconFor(title)
    const withTitle = showTitle && !compact
    return (
        <div
            aria-hidden="true"
            className={cx(
                'absolute inset-0 flex flex-col items-center text-center',
                THEMES[hashOf(seed) % THEMES.length],
                compact ? 'justify-center p-2' : withTitle ? 'justify-center gap-4 p-6' : 'justify-start p-6 pt-[24%]'
            )}
        >
            <span className={cx('pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]', GRID_TEXTURE)} />
            <span
                className={cx(
                    'relative flex items-center justify-center rounded-2xl border border-[rgba(242,226,121,0.45)] bg-black/25 text-[#F2E279] shadow-[0_0_30px_rgba(242,226,121,0.25)]',
                    compact ? 'h-10 w-10 rounded-xl' : 'h-16 w-16'
                )}
            >
                <Icon size={compact ? 20 : 30} strokeWidth={1.75} />
            </span>
            {withTitle && (
                <>
                    <span className="relative line-clamp-3 max-w-[16rem] font-display text-2xl leading-tight text-[#f7f0fa] [text-shadow:0_2px_12px_rgba(0,0,0,0.5)]">
                        {title}
                    </span>
                    <span className="relative text-[10px] font-bold uppercase tracking-[0.25em] text-[#e7c165]">Anwesha 2027 · Workshop</span>
                </>
            )}
        </div>
    )
}

// showTitle: the workshop cards already print the title over the poster, so they turn it off to avoid showing it twice.
export default function WorkshopPoster({
    workshop,
    sizes = '(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw',
    compact = false,
    showTitle = true,
    className,
    children,
}) {
    const src = safePosterUrl(workshop?.poster_url)
    const [failedSrc, setFailedSrc] = useState('')
    const showImage = Boolean(src) && failedSrc !== src
    const title = workshop?.title || 'Workshop'

    return (
        <div className={cx('relative isolate aspect-[4/5] w-full overflow-hidden bg-black', className)}>
            {showImage ? (
                <Image src={src} alt={`${title} poster`} fill unoptimized sizes={sizes} className="object-cover" onError={() => setFailedSrc(src)} />
            ) : (
                <Placeholder title={title} seed={workshop?.workshop_id || title} compact={compact} showTitle={showTitle} />
            )}
            {children}
        </div>
    )
}
