import data from './galleryData.json'
import { publicImage } from '../../lib/publicImage'

export const collections = data.collections.filter((c) => c.photos.length)

// Every photo in walking order, each knowing which collection it hangs in.
export const photos = collections.flatMap((collection) =>
    collection.photos.map((photo) => ({ ...photo, collection }))
)

/** Size of the picture once the white margin baked into the file is cut off. */
export function innerSize({ width, height, border = 0 }) {
    return { w: width - 2 * border, h: height - 2 * border }
}

export const ratioOf = (photo) => {
    const { w, h } = innerSize(photo)
    return w / h
}

export const urlOf = (photo) => encodeURI(publicImage(photo.src))

/** Positions the full file inside an overflow-hidden box so its margin falls outside. */
export function cropStyle(photo) {
    const { border = 0, width, height } = photo
    const { w, h } = innerSize(photo)
    return {
        width: `${(width / w) * 100}%`,
        height: `${(height / h) * 100}%`,
        left: `${(-border / w) * 100}%`,
        top: `${(-border / h) * 100}%`,
    }
}

export const prefersCalm = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function hasWebGL() {
    try {
        const gl = document.createElement('canvas').getContext('webgl2')
        gl?.getExtension('WEBGL_lose_context')?.loseContext()
        return !!gl
    } catch {
        return false
    }
}
