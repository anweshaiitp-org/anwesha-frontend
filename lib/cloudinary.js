export const CLOUDINARY_CLOUD_NAME =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'o8z9g34k'

// Account holding the images listed in cloudinaryImages.json (see publicImage.js).
export const PUBLIC_IMAGES_CLOUD = 'y8cad31y'

/**
 * Builds a Cloudinary delivery URL with automatic format and quality optimization.
 */
export function cloudinaryUrl(publicId, transforms = 'f_auto,q_auto', cloud = CLOUDINARY_CLOUD_NAME) {
    const cleanId = String(publicId || '').replace(/^\/+/, '')
    const prefix = transforms ? `${transforms}/` : ''
    return `https://res.cloudinary.com/${cloud}/image/upload/${prefix}${cleanId}`
}
