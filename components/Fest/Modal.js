import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cx } from './ui'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const SIZES = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
}

export default function Modal({ open, onClose, title, description, children, footer, size = 'md', dismissible = true, banner }) {
    const titleId = useId()
    const descriptionId = useId()
    const panelRef = useRef(null)
    const bodyRef = useRef(null)
    const closeRef = useRef(onClose)
    const dismissRef = useRef(dismissible)
    closeRef.current = onClose
    dismissRef.current = dismissible

    useEffect(() => {
        if (!open) return undefined
        const previous = document.activeElement
        const overflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        const panel = panelRef.current
        const first = panel?.querySelector('[data-autofocus]') || bodyRef.current?.querySelector(FOCUSABLE) || panel?.querySelector(FOCUSABLE)
        ;(first || panel)?.focus()

        const onKeyDown = (event) => {
            // A dropdown or calendar that is open closes first
            if (event.defaultPrevented) return
            if (event.key === 'Escape' && dismissRef.current) {
                event.stopPropagation()
                closeRef.current?.()
                return
            }
            if (event.key !== 'Tab' || !panel) return
            const items = Array.from(panel.querySelectorAll(FOCUSABLE)).filter((node) => node.offsetParent !== null)
            if (items.length === 0) return
            const firstItem = items[0]
            const lastItem = items[items.length - 1]
            if (event.shiftKey && document.activeElement === firstItem) {
                event.preventDefault()
                lastItem.focus()
            } else if (!event.shiftKey && document.activeElement === lastItem) {
                event.preventDefault()
                firstItem.focus()
            }
        }

        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('keydown', onKeyDown)
            document.body.style.overflow = overflow
            if (previous && typeof previous.focus === 'function') previous.focus()
        }
    }, [open])

    if (!open) return null

    return (
        <div
            className="fixed inset-0 z-[100000] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && dismissible) onClose?.()
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={cx(
                    'flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[rgba(212,175,78,0.25)] bg-[color:var(--panel,#1c1023)] text-[#f3ecf7] shadow-[0_30px_80px_rgba(0,0,0,0.7)] outline-none sm:rounded-2xl',
                    SIZES[size] || SIZES.md
                )}
            >
                {banner}
                <div data-part="title" className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
                        {description && <p id={descriptionId} className="mt-1 text-sm text-[#c3b5cd]">{description}</p>}
                    </div>
                    {dismissible && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-full p-1.5 text-[#c3b5cd] transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]"
                            aria-label="Close dialog"
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    )}
                </div>
                <div ref={bodyRef} data-part="body" className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                    {children}
                </div>
                {footer && <div data-part="footer" className="flex flex-wrap justify-end gap-3 border-t border-white/10 px-5 py-4 sm:px-6">{footer}</div>}
            </div>
        </div>
    )
}
