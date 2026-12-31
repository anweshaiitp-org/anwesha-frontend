/**
 * Everything the two lineup sections on /anweshapass show. Edit this file only: the layouts read from it.
 *
 * Photos: put a background-removed PNG or WebP in /public/lineup (chest up, cropped flat at the bottom,
 * about 900px high or more). The white cut-out edge and the black and white look are added in CSS.
 * `photo` is { src, width, height } with the file's size in pixels.
 */

/**
 * Anwesha 2027. To reveal an artist, fill in `name` and `photo`: the silhouette, the question mark
 * and the "to be announced" strip are replaced by the artist.
 * silhouette: 'curls' | 'brim' | 'headphones'. art: 'sun' | 'burst' | 'dots'.
 */
export const upcomingArtists = [
    { id: 'mystery-1', name: null, photo: null, teaser: 'Reveal Coming Soon', silhouette: 'brim', art: 'burst' },
    { id: 'mystery-2', name: null, photo: null, teaser: 'Artist To Be Announced', silhouette: 'curls', art: 'sun' },
    { id: 'mystery-3', name: null, photo: null, teaser: 'Reveal Coming Soon', silhouette: 'headphones', art: 'dots' },
]

/**
 * Artists of earlier editions, in the order they appear. Leave `year` null until it is confirmed.
 * With `photo: null` a marked placeholder silhouette is shown instead.
 * art: 'record' | 'waves' | 'walls' | 'keys' | 'sunset'. scale resizes the cut-out inside its artwork.
 */
export const previousArtists = [
    {
        // Official Anwesha 2026 poster (git 2c7e7c9, public/passes/allartists.png)
        id: 'darshan-raval',
        name: ['Darshan', 'Raval'],
        year: 2026,
        text: 'The voice the closing night was saved for.',
        photo: { src: '/lineup/darshan-raval.webp', width: 554, height: 918 },
        art: 'record',
        scale: 1,
    },
    {
        // Official Anwesha 2026 poster (same file)
        id: 'nikhita-gandhi',
        name: ['Nikhita', 'Gandhi'],
        year: 2026,
        text: 'Eyes shut, mic close, straight into the chorus.',
        photo: { src: '/lineup/nikhita-gandhi.webp', width: 342, height: 345 },
        art: 'waves',
        scale: 1,
    },
    {
        // Official Anwesha 2026 poster (same file)
        id: 'chaar-diwaari',
        name: ['Chaar', 'Diwaari'],
        year: 2026,
        text: 'Camouflage, curls and a stare that will not let you look away.',
        photo: { src: '/lineup/chaar-diwaari.webp', width: 361, height: 537 },
        art: 'walls',
        scale: 1,
    },
    {
        // Official Anwesha 2024 poster (git 9c36286, public/pronite/amit.png)
        id: 'amit-trivedi',
        name: ['Amit', 'Trivedi'],
        year: 2024,
        text: 'The composer behind Badtameez Dil and Pashmina.',
        photo: { src: '/lineup/amit-trivedi.webp', width: 1181, height: 637 },
        art: 'keys',
        scale: 1.2,
    },
]

/** Names on the strip under the collage. Sources: the 2024 Pronite page text, and press coverage of Anwesha 2025. */
export const alsoOnThisStage = ['Armaan Malik', 'SANAM', 'KK']
