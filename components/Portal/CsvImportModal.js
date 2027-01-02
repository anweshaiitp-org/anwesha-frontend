import { useEffect, useMemo, useState } from 'react'
import { Download, FileUp } from 'lucide-react'
import { api } from '../../lib/api'
import { festErrorMessage, passName, stayName } from '../../lib/fest'
import { chunk, entryPayload, readMembersCsv, templateCsv, validateEntries } from '../../lib/memberCsv'
import { cleanEmail } from '../../lib/person'
import Modal from '../Fest/Modal'
import { Alert, Badge, Button, cx } from '../Fest/ui'
import Collapsible from '../ui/collapsible'
import { sortedPasses, stayOnSale } from './PassStayFields'

const BATCH_SIZE = 50
const MAX_FILE_BYTES = 1024 * 1024
const MAX_ROWS = 1000

const downloadTemplate = () => {
    const blob = new Blob([templateCsv()], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'anwesha-members-template.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function FormatGuide({ catalog, targetCollege }) {
    const tiers = sortedPasses(catalog).map((pass) => `${pass.tier} (${passName(pass.tier, pass.label)})`).join(', ')
    const rows = [
        ['full_name', 'Full name as on the college ID'],
        ['email_id', 'A different email for every member'],
        ['phone_number', '10 to 15 digits'],
        ['gender', 'Male, Female, Other or Prefer not to say'],
        ['dob', 'YYYY-MM-DD (DD-MM-YYYY also works)'],
        ['college_name', targetCollege ? `Optional, defaults to ${targetCollege}` : 'College or institute name'],
        ['college_id_number', 'College ID or roll number'],
        ['aadhar_number', '12 digits, needed before checkout'],
        ['pass_tier', tiers || 'THREE_DAY'],
        ['accommodation_variant', stayOnSale(catalog) ? 'ACCOMMODATION (needed for every contingent member)' : 'Leave blank (stays are not on sale)'],
    ]
    return (
        <Collapsible title="Column guide" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm" triggerClassName="font-semibold text-[#e7c165]">
            <dl className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-[180px_1fr]">
                {rows.map(([column, help]) => (
                    <div key={column} className="contents">
                        <dt className="font-mono text-xs text-[#f3ecf7]">{column}</dt>
                        <dd className="text-xs text-[#c3b5cd]">{help}</dd>
                    </div>
                ))}
            </dl>
        </Collapsible>
    )
}

export default function CsvImportModal({ open, onClose, formId, form, catalog, members, onImported }) {
    const [fileName, setFileName] = useState('')
    const [parseError, setParseError] = useState('')
    const [rawEntries, setRawEntries] = useState([])
    const [serverErrors, setServerErrors] = useState({})
    const [imported, setImported] = useState({})
    const [importing, setImporting] = useState(false)
    const [progress, setProgress] = useState(null)
    const [importError, setImportError] = useState('')

    useEffect(() => {
        if (!open) return
        setFileName('')
        setParseError('')
        setRawEntries([])
        setServerErrors({})
        setImported({})
        setProgress(null)
        setImportError('')
    }, [open])

    const existingEmails = useMemo(
        () => new Set(members.filter((member) => member.status !== 'CANCELLED').map((member) => cleanEmail(member.email_id))),
        [members]
    )

    const entries = useMemo(() => {
        const validated = validateEntries(rawEntries, {
            allowedTiers: sortedPasses(catalog).map((pass) => pass.tier),
            stayAllowed: stayOnSale(catalog),
            variants: (catalog?.accommodation?.variants || []).map((entry) => entry.variant),
            existingEmails,
        })
        return validated.map((entry) => {
            const email = entry.values.email_id
            if (imported[email]) return { ...entry, imported: true, errors: [] }
            if (serverErrors[email]) return { ...entry, errors: [...entry.errors, serverErrors[email]] }
            return entry
        })
    }, [rawEntries, catalog, existingEmails, imported, serverErrors])

    const ready = entries.filter((entry) => !entry.imported && entry.errors.length === 0)
    const failed = entries.filter((entry) => !entry.imported && entry.errors.length > 0)
    const importedCount = entries.filter((entry) => entry.imported).length
    const remaining = form.max_capacity ? Math.max(0, form.max_capacity - (form.current_uses || 0)) : Infinity

    const handleFile = async (event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        setParseError('')
        setImportError('')
        setServerErrors({})
        setImported({})
        setProgress(null)
        if (file.size > MAX_FILE_BYTES) {
            setParseError('This file is larger than 1 MB. Split it into smaller files.')
            return
        }
        const text = await file.text()
        const { error, entries: parsed } = readMembersCsv(text, { defaultCollege: form.target_college || '' })
        setFileName(file.name)
        if (error) {
            setRawEntries([])
            setParseError(error)
            return
        }
        if (parsed.length === 0) {
            setRawEntries([])
            setParseError('No member rows found under the header row.')
            return
        }
        if (parsed.length > MAX_ROWS) {
            setRawEntries([])
            setParseError(`A file can have at most ${MAX_ROWS} members.`)
            return
        }
        setRawEntries(parsed)
    }

    const runImport = async () => {
        if (importing || ready.length === 0) return
        if (ready.length > remaining) {
            setImportError(`Only ${remaining} more member${remaining === 1 ? '' : 's'} can be added to this registration. Remove some rows and try again.`)
            return
        }
        setImporting(true)
        setImportError('')
        const batches = chunk(ready, BATCH_SIZE)
        let added = 0
        for (let index = 0; index < batches.length; index += 1) {
            setProgress({ batch: index + 1, batches: batches.length, added })
            const batch = batches[index]
            const result = await api.post(`/portal/${encodeURIComponent(formId)}/members`, { members: batch.map(entryPayload) })
            if (!result.ok) {
                if (Array.isArray(result.details)) {
                    const flagged = {}
                    result.details.forEach((email) => {
                        flagged[cleanEmail(email)] = result.code === 'PASS_EXISTS' ? 'Already has a fest pass.' : festErrorMessage(result)
                    })
                    setServerErrors((current) => ({ ...current, ...flagged }))
                }
                setImportError(`Stopped at batch ${index + 1} of ${batches.length}: ${festErrorMessage(result)}${added ? ` ${added} member${added === 1 ? ' was' : 's were'} imported before this.` : ''}`)
                break
            }
            added += batch.length
            setImported((current) => {
                const next = { ...current }
                batch.forEach((entry) => {
                    next[entry.values.email_id] = true
                })
                return next
            })
        }
        setProgress(null)
        setImporting(false)
        if (added > 0) onImported(added)
    }

    return (
        <Modal
            open={open}
            onClose={importing ? undefined : onClose}
            dismissible={!importing}
            size="xl"
            title="Import members from CSV"
            description="Upload a spreadsheet saved as CSV. Rows are checked here before anything is saved, then sent in batches of 50."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={importing}>
                        {importedCount > 0 && ready.length === 0 ? 'Done' : 'Close'}
                    </Button>
                    <Button onClick={runImport} loading={importing} loadingLabel={progress ? `Importing batch ${progress.batch} of ${progress.batches}…` : 'Importing…'} disabled={ready.length === 0}>
                        Import {ready.length} member{ready.length === 1 ? '' : 's'}
                    </Button>
                </>
            }
        >
            <div className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row">
                    <Button variant="secondary" onClick={downloadTemplate}>
                        <Download size={16} aria-hidden="true" />
                        Download template
                    </Button>
                    <label
                        htmlFor="csv-file"
                        className={cx(
                            'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e7c165] px-4 py-2.5 text-sm font-semibold text-[#1c1023] transition hover:brightness-110 focus-within:ring-2 focus-within:ring-[#e7c165] focus-within:ring-offset-2 focus-within:ring-offset-[#1c1023]',
                            importing && 'pointer-events-none opacity-50'
                        )}
                    >
                        <FileUp size={16} aria-hidden="true" />
                        {fileName ? 'Choose another file' : 'Choose CSV file'}
                        <input id="csv-file" type="file" accept=".csv,text/csv" className="sr-only" onChange={handleFile} disabled={importing} />
                    </label>
                    {fileName && <span className="self-center truncate text-sm text-[#c3b5cd]">{fileName}</span>}
                </div>

                <FormatGuide catalog={catalog} targetCollege={form.target_college} />

                {parseError && <Alert tone="danger">{parseError}</Alert>}
                {importError && <Alert tone="danger">{importError}</Alert>}
                {importedCount > 0 && !importing && (
                    <Alert tone="success">
                        {importedCount} member{importedCount === 1 ? '' : 's'} imported as drafts. Go to the Checkout tab to pay for them.
                    </Alert>
                )}

                {entries.length > 0 && (
                    <>
                        <div className="flex flex-wrap gap-2 text-sm" aria-live="polite">
                            <Badge tone="neutral">{entries.length} rows</Badge>
                            <Badge tone="success">{ready.length} ready</Badge>
                            {failed.length > 0 && <Badge tone="danger">{failed.length} need fixing</Badge>}
                            {importedCount > 0 && <Badge tone="gold">{importedCount} imported</Badge>}
                        </div>
                        {failed.length > 0 && (
                            <p className="text-xs text-[#9c8aa8]">Rows with problems are skipped. Fix them in your spreadsheet and upload the file again; imported rows are recognised and skipped.</p>
                        )}
                        <div className="max-h-[50vh] overflow-auto rounded-xl border border-white/10">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead className="sticky top-0 bg-[#241530] text-xs uppercase tracking-wider text-[#9c8aa8]">
                                    <tr>
                                        <th scope="col" className="px-3 py-2">Row</th>
                                        <th scope="col" className="px-3 py-2">Member</th>
                                        <th scope="col" className="px-3 py-2">Pass</th>
                                        <th scope="col" className="px-3 py-2">Stay</th>
                                        <th scope="col" className="px-3 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {entries.map((entry) => (
                                        <tr key={entry.rowNumber} className={entry.errors.length ? 'bg-red-500/[0.04]' : ''}>
                                            <td className="px-3 py-2 align-top tabular-nums text-[#9c8aa8]">{entry.rowNumber}</td>
                                            <td className="px-3 py-2 align-top">
                                                <p className="font-medium text-[#f3ecf7]">{entry.values.full_name || '—'}</p>
                                                <p className="text-xs text-[#9c8aa8]">{entry.values.email_id || 'no email'}</p>
                                            </td>
                                            <td className="px-3 py-2 align-top text-[#c3b5cd]">{entry.values.pass_tier ? passName(entry.values.pass_tier) : entry.values.rawPass || '—'}</td>
                                            <td className="px-3 py-2 align-top text-[#c3b5cd]">{entry.values.accommodation_variant ? stayName(entry.values.accommodation_variant) : '—'}</td>
                                            <td className="px-3 py-2 align-top">
                                                {entry.imported ? (
                                                    <Badge tone="gold">Imported</Badge>
                                                ) : entry.errors.length ? (
                                                    <ul className="space-y-0.5 text-xs text-red-300">
                                                        {entry.errors.map((error) => (
                                                            <li key={error}>{error}</li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <Badge tone="success">Ready</Badge>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    )
}
