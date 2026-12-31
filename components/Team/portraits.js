import portraits from './portraits.json'
import { cloudinaryUrl } from '../../lib/cloudinary'

const driveId = (url) =>
    url
        ?.match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/)
        ?.slice(1)
        .find(Boolean)

/**
 * Cut-out portraits prepared for a member's photo, or null if there are none yet.
 * portraits.json holds, for each photo, where the head is in the picture:
 * [centre x, centre y, face height], as fractions of its width and height, and then how much
 * brightness evens out the photo's exposure. A fifth number raises someone in the group photo,
 * in face heights, where the row in front would cover them.
 */
export function cutoutsOf(member) {
    const id = driveId(member.image)
    const face = portraits[id]
    if (!face) return null
    const publicId = `anwesha/ourteam/portraits/${id}.webp`
    return {
        face,
        full: cloudinaryUrl(publicId),
        small: cloudinaryUrl(publicId, 'w_240,c_scale,f_auto,q_auto'),
    }
}
