import { useEffect, useId, useRef, useState } from 'react'
import { CheckCircle2, FileText, Image as ImageIcon, Loader2, UploadCloud, X } from 'lucide-react'
import { cx } from './ui'
import useDocumentCheck from './useDocumentCheck'

const formatSize = (bytes) =>
    bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export default function FileDropzone({
    label,
    hint,
    required,
    accept,
    allowedMimeTypes = [],
    allowedExtensions = [],
    maxBytes = 5 * 1024 * 1024,
    file,
    existingUploaded = false,
    onFileSelect,
    error,
    disabled = false,
    kind = 'file',
    /** Called with true while a file is being checked or stands refused, so the form can hold its submit button. */
    onBlockedChange,
}) {
    const inputId = useId()
    const inputRef = useRef(null)
    const [dragging, setDragging] = useState(false)
    const [localError, setLocalError] = useState('')
    const [previewUrl, setPreviewUrl] = useState('')
    const documentCheck = useDocumentCheck()

    const notifyBlocked = useRef(onBlockedChange)
    notifyBlocked.current = onBlockedChange
    useEffect(() => {
        notifyBlocked.current?.(documentCheck.blocked)
    }, [documentCheck.blocked])
    useEffect(() => () => notifyBlocked.current?.(false), [])

    const validateAndSet = async (selected) => {
        if (!selected) return
        const mime = String(selected.type || '').toLowerCase()
        const ext = String(selected.name || '').split('.').pop().toLowerCase()
        const mimeOk = allowedMimeTypes.length === 0 || allowedMimeTypes.includes(mime)
        const extOk = allowedExtensions.length === 0 || allowedExtensions.includes(ext)

        if (!mimeOk && !extOk) {
            setLocalError(`Invalid file type. Allowed: ${allowedExtensions.map((e) => e.toUpperCase()).join(', ') || accept}`)
            return
        }
        if (allowedExtensions.length > 0 && !extOk) {
            setLocalError(`Please upload a ${allowedExtensions.map((e) => `.${e}`).join(' / ')} file.`)
            return
        }
        if (selected.size > maxBytes) {
            setLocalError(`File is ${formatSize(selected.size)}. Maximum allowed size is ${formatSize(maxBytes)}.`)
            return
        }

        setLocalError('')
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        setPreviewUrl('')
        // The earlier file must not go out while its replacement is checked or after that one is refused.
        onFileSelect(null)
        const passed = await documentCheck.check(selected)
        if (passed === null) return
        if (!passed) {
            if (inputRef.current) inputRef.current.value = ''
            return
        }
        if (mime.startsWith('image/')) setPreviewUrl(URL.createObjectURL(selected))
        onFileSelect(selected)
    }

    const clearFile = (event) => {
        event.stopPropagation()
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        setPreviewUrl('')
        setLocalError('')
        documentCheck.reset()
        if (inputRef.current) inputRef.current.value = ''
        onFileSelect(null)
    }

    const displayError = localError || documentCheck.error || error
    const Icon = kind === 'image' ? ImageIcon : FileText

    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wider text-[#c3b5cd]">
                {label}
                {required && <span className="text-red-400" aria-hidden="true"> *</span>}
            </label>

            <div
                role="button"
                tabIndex={disabled ? -1 : 0}
                onClick={() => !disabled && inputRef.current?.click()}
                onKeyDown={(event) => {
                    if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault()
                        inputRef.current?.click()
                    }
                }}
                onDragEnter={(event) => {
                    event.preventDefault()
                    if (!disabled) setDragging(true)
                }}
                onDragOver={(event) => {
                    event.preventDefault()
                    if (!disabled) setDragging(true)
                }}
                onDragLeave={(event) => {
                    event.preventDefault()
                    setDragging(false)
                }}
                onDrop={(event) => {
                    event.preventDefault()
                    setDragging(false)
                    if (disabled) return
                    const dropped = event.dataTransfer?.files?.[0]
                    if (dropped) validateAndSet(dropped)
                }}
                className={cx(
                    'flex min-h-[124px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e7c165]',
                    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                    dragging
                        ? 'border-[#e7c165] bg-[rgba(231,193,101,0.12)]'
                        : displayError
                        ? 'border-red-400/70 bg-red-950/20'
                        : file || existingUploaded
                        ? 'border-emerald-400/50 bg-emerald-950/20'
                        : 'border-[rgba(212,175,78,0.28)] bg-[#241530] hover:border-[rgba(212,175,78,0.55)]'
                )}
            >
                <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept={accept}
                    disabled={disabled}
                    onChange={(event) => validateAndSet(event.target.files?.[0])}
                    className="sr-only"
                />

                {documentCheck.checking ? (
                    <p role="status" className="flex items-center gap-2 text-sm font-semibold text-[#f3ecf7]">
                        <Loader2 size={18} className="animate-spin text-[#e7c165]" aria-hidden="true" />
                        Checking document…
                    </p>
                ) : file ? (
                    <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2 text-left">
                        <div className="flex min-w-0 items-center gap-2.5">
                            {previewUrl ? (
                                <img src={previewUrl} alt="Preview" className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/10" />
                            ) : (
                                <Icon size={20} className="shrink-0 text-emerald-300" aria-hidden="true" />
                            )}
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#f3ecf7]">{file.name}</p>
                                <p className="text-xs text-emerald-300">{formatSize(file.size)} · Ready to upload</p>
                            </div>
                        </div>
                        {!disabled && (
                            <button
                                type="button"
                                onClick={clearFile}
                                aria-label="Remove file"
                                className="rounded-lg p-1.5 text-[#c3b5cd] hover:bg-white/10 hover:text-red-300"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <UploadCloud size={26} className={cx('mb-2', dragging ? 'text-[#e7c165]' : 'text-[#c3b5cd]')} aria-hidden="true" />
                        <p className="text-sm font-semibold text-[#f3ecf7]">
                            Drag &amp; drop here, or <span className="text-[#e7c165] underline">browse</span>
                        </p>
                        {hint && <p className="mt-1 text-xs text-[#9c8aa8]">{hint}</p>}
                        {existingUploaded && (
                            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                                <CheckCircle2 size={12} aria-hidden="true" /> Already uploaded (drop a file to replace)
                            </p>
                        )}
                    </>
                )}
            </div>

            {displayError && (
                <p role="alert" className="text-xs font-medium text-red-300">
                    {displayError}
                    {documentCheck.error && !disabled && (
                        <button type="button" onClick={clearFile} className="ml-2 underline hover:text-red-200">
                            Dismiss
                        </button>
                    )}
                </p>
            )}
        </div>
    )
}
