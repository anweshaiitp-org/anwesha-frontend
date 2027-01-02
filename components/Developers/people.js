import { cutoutsOf } from '../Team/portraits'

/*
 * Who is on the developers page. Coords are the web team of the team sheet, subcoords are
 * listed here. Photos are cut-outs (no background) in public/developers: black and white for
 * coords, blue and cream for subcoords. `face` is [centre x, centre y, face height] as
 * fractions of the picture, and `aspect` is its width / height.
 */
const UNKNOWN = {
    src: '/developers/unknown.svg',
    face: [0.5, 0.315, 0.36],
    aspect: 640 / 1000,
}

// In the order they appear. The sheet's own links win over these.
const COORDS = [
    {
        name: 'Mrinal Satyarthi',
        instagram: 'https://www.instagram.com/m_s_sat',
        linkedin: 'https://linkedin.com/in/mrinal-satyarthi',
        portfolio: 'https://ms-sat.live',
        photo: {
            src: '/developers/coords/mrinal.webp',
            face: [0.517, 0.278, 0.34],
            aspect: 720 / 1051,
        },
    },
    {
        name: 'Prashant Raj',
        instagram: 'https://www.instagram.com/razzprashant0',
        linkedin: 'https://www.linkedin.com/in/prashant-raj-710845318',
        portfolio: 'https://portfolio-tau-ten-kyqbg3yaus.vercel.app/',
        photo: {
            src: '/developers/coords/prashant.webp',
            face: [0.545, 0.325, 0.36],
            aspect: 720 / 1082,
        },
    },
    {
        name: 'Devyansh Kumar',
        instagram: 'https://www.instagram.com/devyansh_iitp',
        linkedin: 'https://www.linkedin.com/in/devyanshkumar',
        photo: {
            src: '/developers/coords/devyansh.webp',
            face: [0.478, 0.288, 0.28],
            aspect: 720 / 1167,
        },
    },
    {
        name: 'Anmol Agarwal',
        instagram: 'https://www.instagram.com/anmolagarwal965/',
        linkedin: 'https://www.linkedin.com/in/anmol-agarwal-175503327/',
        photo: {
            src: '/developers/coords/anmol.webp',
            face: [0.497, 0.298, 0.264],
            aspect: 720 / 1167,
        },
    },
]

const SUBCOORDS = [
    {
        name: 'Anirudh Karthikeyan',
        linkedin: 'https://www.linkedin.com/in/anirudh-karthikeyan-5b9055314/',
        photo: {
            src: '/developers/subcoords/anirudh.webp',
            face: [0.523, 0.386, 0.386],
            aspect: 640 / 828,
        },
    },
    {
        name: 'Goutam Kumar Ghosal',
        linkedin: 'https://www.linkedin.com/in/goutam-kumar-ghosal-24885a367/',
        instagram: 'https://www.instagram.com/goutam.py?avpt=ZHkyY2tsODBjZmo5',
        photo: {
            src: '/developers/subcoords/goutam.webp',
            face: [0.5, 0.332, 0.364],
            aspect: 640 / 839,
        },
    },
    {
        name: 'Tanvi Mishra',
        linkedin: 'https://www.linkedin.com/in/tanvi-mishra-b4a95337a?utm_source=share_via&utm_content=profile&utm_medium=member_android',
        instagram: 'https://www.instagram.com/tanu_m__29?dmpr=dzQ4anhxaXM2Y2d5',
        photo: {
            src: '/developers/subcoords/tanvi.webp',
            face: [0.537, 0.378, 0.392],
            aspect: 640 / 1149,
        },
    },
    {
        name: 'Devaansh Jaiswal',
        linkedin: 'https://www.linkedin.com/in/devaansh-jaiswal-57a964218/',
        photo: {
            src: '/developers/subcoords/devaansh.webp',
            face: [0.5, 0.293, 0.3],
            aspect: 640 / 1019,
        },
    },
    {
        name: 'Rajiv Karn',
        linkedin: 'https://www.linkedin.com/in/rajiv-karn-04a142368',
        instagram: 'https://www.instagram.com/the_rajiv_karn.07?avpt=MXZxajJmYXBrMzEwMw==',
        photo: {
            src: '/developers/subcoords/rajiv.webp',
            face: [0.555, 0.365, 0.395],
            aspect: 640 / 865,
        },
    },
]

const keyOf = ({ name }) => name.trim().toLowerCase()
const findIn = (list, member) => list.find((m) => keyOf(m) === keyOf(member))

// Someone new in the sheet: their cut-out from the team page, if it is ready
function teamPhotoOf(member) {
    const cutouts = cutoutsOf(member)
    return cutouts
        ? { src: cutouts.full, face: cutouts.face, aspect: 480 / 778 }
        : UNKNOWN
}

function toPerson(member) {
    const name = member.name.trim()
    return {
        name,
        firstName: name.split(/\s+/)[0],
        photo: member.photo || teamPhotoOf(member),
        links: [
            ['Instagram', member.instagram],
            ['LinkedIn', member.linkedin],
            ['Portfolio', member.portfolio],
        ]
            .filter(([, href]) => href)
            .map(([label, href]) => ({ label, href })),
    }
}

/** The web team of the sheet as coords, and the subcoords. Without the sheet, the known coords. */
export function peopleFrom(sheetMembers) {
    const inSheet = sheetMembers.filter((m) => !findIn(SUBCOORDS, m))
    const known = COORDS.flatMap((coord) => {
        if (inSheet.length === 0) return [coord]
        const row = findIn(inSheet, coord)
        if (!row) return []
        return [
            {
                ...coord,
                instagram: row.instagram || coord.instagram,
                linkedin: row.linkedin || coord.linkedin,
            },
        ]
    })
    const others = inSheet.filter((m) => !findIn(COORDS, m))
    return {
        coords: [...known, ...others].map(toPerson),
        subcoords: SUBCOORDS.map(toPerson),
    }
}
