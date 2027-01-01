/** Height of the site's menu, which stays above the scenes */
export const NAVBAR = 70

/** Strips of paper in one subcoord's portrait */
export const STRIPS = 14

const RED = { ground: '#a50d18', word: '#ffffff', ink: '#ffffff' }
const BONE = { ground: '#f3e8dc', word: '#a50d18', ink: '#1b0505' }
const BLACK = { ground: '#150304', word: '#c3101e', ink: '#f3e8dc' }

/** Background, giant word and text of a coord's scene. 0 is the group photo. */
export const lookOf = (scene) => [RED, BONE, BLACK, BONE][scene % 4]
