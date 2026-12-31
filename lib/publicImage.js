import images from './cloudinaryImages.json'
import { cloudinaryUrl, PUBLIC_IMAGES_CLOUD } from './cloudinary'

/**
 * Cloudinary URL for an image in public/, given its site path ("/gallery/photos/x.webp").
 * cloudinaryImages.json is written by scripts/upload-images.mjs; a path that is not in it
 * has not been uploaded, so it is returned unchanged and served from public/.
 * SVGs are delivered as they are, since a format change would turn them into pixels.
 */
export function publicImage(path, transforms = /\.svg$/i.test(path) ? '' : undefined) {
    const id = images[path]
    return id ? cloudinaryUrl(id, transforms, PUBLIC_IMAGES_CLOUD) : path
}
