import { getDriveImageCandidates } from '../../lib/teamSheet'
import { cutoutsOf } from '../Team/portraits'

/*
 * Developers who are not in the team sheet, and photos used on this page only.
 * Pictures live in public/developers. `face` is [centre x, centre y, face height] as
 * fractions of the picture, and `aspect` is its width / height.
 * To give Rajiv a photo, add a cut-out there and replace UNKNOWN on his line.
 */
const UNKNOWN = {
    src: '/developers/unknown.svg',
    face: [0.5, 0.315, 0.36],
    aspect: 640 / 1000,
}

const EXTRA_DEVELOPERS = [
    {
        name: 'Rajiv Karn',
        linkedin: 'https://www.linkedin.com/in/rajiv-karn-04a142368',
        instagram: 'https://www.instagram.com/the_rajiv_karn.07?avpt=MXZxajJmYXBrMzEwMw==',
        photo: {
            src: '/developers/rajiv.webp',
            face: [0.555, 0.365, 0.395],
            aspect: 640 / 865,
        },
    },
    {
        name: 'Devaansh Jaiswal',
        linkedin: 'https://www.linkedin.com/in/devaansh-jaiswal-57a964218/',
        photo: {
            src: '/developers/devaansh.webp',
            face: [0.5, 0.293, 0.3],
            aspect: 840 / 1337,
        },
    },
    {
        name: 'Tanvi Mishra',
        linkedin: 'https://www.linkedin.com/in/tanvi-mishra-b4a95337a?utm_source=share_via&utm_content=profile&utm_medium=member_android',
        instagram: 'https://www.instagram.com/tanu_m__29?dmpr=dzQ4anhxaXM2Y2d5',
        photo: {
            src: '/developers/tanvi.webp',
            face: [0.537, 0.378, 0.392],
            aspect: 936 / 1681,
        },
    },
    {
        name: 'Anirudh Karthikeyan',
        linkedin: 'https://www.linkedin.com/in/anirudh-karthikeyan-5b9055314/',
        photo: {
            src: '/developers/anirudh.webp',
            face: [0.523, 0.386, 0.386],
            aspect: 405 / 524,
        },
    },
    {
        name: 'Goutam Kumar Ghosal',
        linkedin: 'https://www.linkedin.com/in/goutam-kumar-ghosal-24885a367/',
        instagram: 'https://www.instagram.com/goutam.py?avpt=ZHkyY2tsODBjZmo5',
        photo: {
            src: '/developers/goutam.webp',
            face: [0.5, 0.332, 0.364],
            aspect: 956 / 1254,
        },
    },

]

const OWN_PHOTOS = {
    'mrinal satyarthi': {
        src: '/developers/mrinal.webp',
        face: [0.517, 0.278, 0.34],
        aspect: 1055 / 1539,
    },
}

// Each person's own colour, and the colour the stage floods with behind them
const COLOURS = [
    ['#ff7bd0', '#b9ff12'],
    ['#3fe0ff', '#ff7a2f'],
    ['#ffd44f', '#9b8cff'],
    ['#9b8cff', '#ffd44f'],
    ['#b9ff12', '#ff7bd0'],
    ['#ff6b6b', '#3fe0ff'],
    ['#2ff0a8', '#ff8f5a'],
    ['#ff7a2f', '#7db4ff'],
    ['#ffffff', '#2ff0a8'],
]

const keyOf = (name) => name.trim().toLowerCase()

function photoOf(member) {
    const own = member.photo || OWN_PHOTOS[keyOf(member.name)]
    if (own) return own
    const cutouts = cutoutsOf(member)
    if (cutouts) {
        return {
            src: cutouts.full,
            face: cutouts.face,
            aspect: 480 / 778,
            light: cutouts.face[3],
        }
    }
    // Someone new in the sheet without a cut-out yet
    const [first] = getDriveImageCandidates(member.image)
    return first.startsWith('http') ? { src: first } : UNKNOWN
}

/** The web team from the sheet, then everyone listed here, each with colours and a photo. */
export function peopleFrom(sheetMembers) {
    const inSheet = new Set(sheetMembers.map((m) => keyOf(m.name)))
    return [
        ...sheetMembers,
        ...EXTRA_DEVELOPERS.filter((m) => !inSheet.has(keyOf(m.name))),
    ].map((member, i) => {
        const [colour, flood] = COLOURS[i % COLOURS.length]
        const name = member.name.trim()
        return {
            name,
            firstName: name.split(/\s+/)[0],
            instagram: member.instagram || null,
            handle: member.instagram?.match(/instagram\.com\/([\w.]+)/i)?.[1],
            linkedin: member.linkedin || null,
            photo: photoOf(member),
            colour,
            flood,
        }
    })
}
