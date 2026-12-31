/**
 * Checks a chosen document inside the browser, before it is uploaded. Nothing leaves the device and no password is
 * ever asked for. This is a help for the user, not a security boundary: anyone can skip it, so the server has to
 * run its own check on the stored file.
 */

export const DOCUMENT_ERRORS = {
    PASSWORD: 'Password-protected PDFs are not accepted. Please remove the password and upload the PDF again.',
    EMPTY: 'This file is empty. Please choose another file.',
    UNREADABLE: 'This file could not be read. Please choose it again.',
    UNSUPPORTED: 'This file type is not supported. Please upload a valid PDF or a supported image file.',
    MISMATCH: 'The contents of this file do not match its file type. Please upload the original file.',
    CORRUPT_PDF: 'This PDF is damaged or invalid. Please upload a working copy.',
    CORRUPT_IMAGE: 'This image is damaged or invalid. Please upload a working copy.',
    UNAVAILABLE: 'We could not check this PDF. Check your connection and choose the file again.',
}

const TYPE_BY_EXTENSION = { pdf: 'pdf', png: 'png', jpg: 'jpeg', jpeg: 'jpeg' }
const PDF_TIMEOUT_MS = 20000

const failed = (code) => ({ ok: false, code, message: DOCUMENT_ERRORS[code] })

/** What the file says it is, from its type or its name. */
const claimedKind = (file) => {
    const type = String(file.type || '').toLowerCase()
    if (type === 'application/pdf') return 'pdf'
    if (type === 'image/png') return 'png'
    if (type === 'image/jpeg' || type === 'image/jpg') return 'jpeg'
    return TYPE_BY_EXTENSION[
        String(file.name || '')
            .split('.')
            .pop()
            .toLowerCase()
    ]
}

/** What the file really is, from its first bytes. A PDF header may sit anywhere in the first 1024 bytes. */
const actualKind = (bytes) => {
    const starts = (...signature) => signature.every((byte, index) => bytes[index] === byte)
    if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png'
    if (starts(0xff, 0xd8, 0xff)) return 'jpeg'
    if (String.fromCharCode(...bytes.subarray(0, 1024)).includes('%PDF-')) return 'pdf'
    return ''
}

let pdfLibrary

/** Loaded only when someone picks a PDF. Its parser is bundled with the site, so no outside worker is fetched. */
const loadPdfLibrary = () => {
    pdfLibrary ??= Promise.all([
        import('pdfjs-dist/legacy/build/pdf.mjs'),
        import('pdfjs-dist/legacy/build/pdf.worker.mjs'),
    ])
        .then(([pdfjs, worker]) => {
            globalThis.pdfjsWorker = worker
            return pdfjs
        })
        .catch((error) => {
            pdfLibrary = undefined
            throw error
        })
    return pdfLibrary
}

async function checkPdf(data) {
    let pdfjs
    try {
        pdfjs = await loadPdfLibrary()
    } catch {
        return failed('UNAVAILABLE')
    }

    const task = pdfjs.getDocument({
        data,
        isEvalSupported: false,
        disableFontFace: true,
        enableXfa: false,
        stopAtErrors: true,
        verbosity: 0,
    })
    let timer
    const inspect = async () => {
        const pdf = await task.promise
        // Permissions exist only on encrypted files, including those that open without asking for a password.
        if (await pdf.getPermissions()) return failed('PASSWORD')
        await pdf.getPage(1)
        return { ok: true }
    }
    try {
        return await Promise.race([
            inspect(),
            new Promise((resolve) => {
                timer = setTimeout(() => resolve(failed('CORRUPT_PDF')), PDF_TIMEOUT_MS)
            }),
        ])
    } catch (error) {
        return failed(error?.name === 'PasswordException' ? 'PASSWORD' : 'CORRUPT_PDF')
    } finally {
        clearTimeout(timer)
        task.destroy().catch(() => {})
    }
}

const checkImage = (file) =>
    new Promise((resolve) => {
        const url = URL.createObjectURL(file)
        const image = new Image()
        const finish = (result) => {
            URL.revokeObjectURL(url)
            resolve(result)
        }
        image.onload = () => finish(image.naturalWidth > 0 ? { ok: true } : failed('CORRUPT_IMAGE'))
        image.onerror = () => finish(failed('CORRUPT_IMAGE'))
        image.src = url
    })

/**
 * Resolves to `{ ok: true }` or `{ ok: false, code, message }`, and never rejects.
 * Each form keeps its own rules for accepted types and file size, and runs them first.
 */
export async function validateDocument(file) {
    if (!file?.size) return failed('EMPTY')
    let bytes
    try {
        bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
        return failed('UNREADABLE')
    }
    const claimed = claimedKind(file)
    if (!claimed) return failed('UNSUPPORTED')
    const actual = actualKind(bytes)
    if (!actual) return failed(claimed === 'pdf' ? 'CORRUPT_PDF' : 'CORRUPT_IMAGE')
    // A JPG saved under a .png name still opens everywhere, so only a PDF/image mix-up is refused.
    if ((actual === 'pdf') !== (claimed === 'pdf')) return failed('MISMATCH')
    return actual === 'pdf' ? checkPdf(bytes) : checkImage(file)
}
