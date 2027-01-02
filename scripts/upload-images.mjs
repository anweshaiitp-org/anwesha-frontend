/**
 * Uploads images from public/ to Cloudinary and records them in lib/cloudinaryImages.json,
 * which lib/publicImage.js uses to turn a public path into a Cloudinary URL.
 *
 *   npm run upload-images -- --dry-run     list what would be uploaded
 *   npm run upload-images                  upload the gallery photos and sponsor logos
 *   npm run upload-images -- events/latest upload other folders or files inside public/
 *
 * Needs CLOUDINARY_URL, or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and
 * CLOUDINARY_API_SECRET, in .env or .env.local. Never prefix the secret with NEXT_PUBLIC_.
 * Images already in the map are skipped, so an interrupted run can be started again.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = path.join(ROOT, 'public')
const MAP_FILE = path.join(ROOT, 'lib/cloudinaryImages.json')
// Gallery photos and sponsor logos only: arrows, buttons, backgrounds and home27 stay in public/.
const FOLDERS = ['gallery/photos', 'images/gallery', 'sponsors/2023', 'sponsors/2026', 'sponsors/fallbacks']
const IMAGE = /\.(png|jpe?g|webp|avif|svg)$/i
const MAX_BYTES = 10 * 1024 * 1024 // per-image limit on Cloudinary's free plan
const PARALLEL = 4

function credentials() {
    // Variables that are already set win, so .env.local goes first.
    for (const name of ['.env.local', '.env']) {
        const file = path.join(ROOT, name)
        if (existsSync(file)) process.loadEnvFile(file)
    }
    const env = process.env
    const url = env.CLOUDINARY_URL?.match(/^cloudinary:\/\/([^:]+):([^@]+)@([^/?]+)/)
    const cloud = env.CLOUDINARY_CLOUD_NAME || url?.[3]
    const key = env.CLOUDINARY_API_KEY || url?.[1]
    const secret = env.CLOUDINARY_API_SECRET || url?.[2]
    if (!cloud || !key || !secret) {
        throw new Error(
            'Cloudinary credentials missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env'
        )
    }
    // The site builds its URLs from this name; uploading elsewhere would break every image.
    const siteCloud = readFileSync(path.join(ROOT, 'lib/cloudinary.js'), 'utf8').match(
        /PUBLIC_IMAGES_CLOUD = '([^']+)'/
    )?.[1]
    if (cloud !== siteCloud) {
        throw new Error(
            `Credentials are for cloud "${cloud}" but the site loads images from "${siteCloud}". Update PUBLIC_IMAGES_CLOUD in lib/cloudinary.js to match.`
        )
    }
    return { cloud, key, secret }
}

function imagesIn(folder) {
    const dir = path.resolve(PUBLIC, folder)
    if (dir !== PUBLIC && !dir.startsWith(PUBLIC + path.sep)) {
        throw new Error(`${folder} is outside public/`)
    }
    if (!existsSync(dir)) return []
    if (statSync(dir).isFile()) return IMAGE.test(dir) ? [dir] : []
    return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && IMAGE.test(entry.name))
        .map((entry) => path.join(entry.parentPath, entry.name))
}

const sitePath = (file) => '/' + path.relative(PUBLIC, file).split(path.sep).join('/')

/** anwesha/<folders>/<name>, adding the extension when x.png and x.webp both exist. */
function publicIdFor(site, taken) {
    const ext = path.extname(site)
    const clean = (s) => s.replace(/[^\w/-]+/g, '-')
    const base = 'anwesha' + clean(site.slice(0, -ext.length))
    let id = base
    for (let n = 1; taken.has(id); n++) id = `${base}-${ext.slice(1).toLowerCase()}${n > 1 ? n : ''}`
    taken.add(id)
    return id
}

async function upload(file, publicId, { cloud, key, secret }) {
    const params = {
        overwrite: 'false',
        public_id: publicId,
        timestamp: String(Math.floor(Date.now() / 1000)),
    }
    const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&')
    const form = new FormData()
    for (const [k, v] of Object.entries(params)) form.append(k, v)
    form.append('api_key', key)
    form.append('signature', createHash('sha1').update(toSign + secret).digest('hex'))
    const bytes = readFileSync(file)
    form.append('file', new Blob([bytes]), path.basename(file))

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(180_000),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error?.message || `HTTP ${res.status}`)
    // Nothing is overwritten, so an ID already in use comes back as the picture stored there.
    if (body.existing && body.etag !== createHash('md5').update(bytes).digest('hex')) {
        throw new Error(`a different image already exists at ${publicId}`)
    }
    return `v${body.version}/${body.public_id}.${body.format}`
}

function saveMap(map) {
    const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1)))
    writeFileSync(MAP_FILE + '.tmp', JSON.stringify(sorted, null, 4) + '\n')
    renameSync(MAP_FILE + '.tmp', MAP_FILE)
}

async function main() {
    const args = process.argv.slice(2)
    const dryRun = args.includes('--dry-run')
    const unknown = args.find((a) => a.startsWith('--') && a !== '--dry-run')
    if (unknown) throw new Error(`Unknown option ${unknown}`)
    const folders = args.filter((a) => !a.startsWith('--'))

    const map = JSON.parse(readFileSync(MAP_FILE, 'utf8'))
    const taken = new Set(
        Object.values(map).map((v) => v.replace(/^v\d+\//, '').replace(/\.\w+$/, ''))
    )
    const files = [...new Set((folders.length ? folders : FOLDERS).flatMap(imagesIn))].sort()

    const queue = []
    const failed = []
    for (const file of files) {
        const site = sitePath(file)
        if (map[site]) continue
        const id = publicIdFor(site, taken)
        const size = statSync(file).size
        if (size > MAX_BYTES) failed.push(`${site}: ${(size / 1048576).toFixed(1)} MB, over the 10 MB limit`)
        else queue.push({ file, site, id, size })
    }
    const mb = queue.reduce((sum, item) => sum + item.size, 0) / 1048576
    console.log(`${files.length} images found, ${queue.length} to upload (${mb.toFixed(0)} MB)`)

    if (dryRun) {
        for (const { site, id } of queue) console.log(`${site} -> ${id}`)
    } else if (queue.length) {
        const creds = credentials()
        const total = queue.length
        let done = 0
        const worker = async () => {
            for (let item; (item = queue.shift()); ) {
                try {
                    map[item.site] = await upload(item.file, item.id, creds)
                    saveMap(map)
                    console.log(`[${++done}/${total}] ${item.site}`)
                } catch (err) {
                    failed.push(`${item.site}: ${err.message}`)
                }
            }
        }
        await Promise.all(Array.from({ length: PARALLEL }, worker))
        console.log(`Uploaded ${done} of ${total}`)
    }

    if (failed.length) {
        console.error(`\nNot uploaded (${failed.length}):\n  ${failed.join('\n  ')}`)
        process.exitCode = 1
    }
}

main().catch((err) => {
    console.error(err.message)
    process.exitCode = 1
})
