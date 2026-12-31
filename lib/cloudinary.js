export const CLOUDINARY_CLOUD_NAME =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'o8z9g34k'

/**
 * Builds a Cloudinary delivery URL with automatic format and quality optimization.
 */
export function cloudinaryUrl(publicId, transforms = 'f_auto,q_auto') {
    const cleanId = String(publicId || '').replace(/^\/+/, '')
    const prefix = transforms ? `${transforms}/` : ''
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${prefix}${cleanId}`
}
