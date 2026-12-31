import portraits from './portraits.json'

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
    return {
        face,
        full: `/ourteam/portraits/${id}.webp`,
        small: `/ourteam/portraits/small/${id}.webp`,
    }
}
