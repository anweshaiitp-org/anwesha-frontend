import { useRouter } from 'next/router'

/** Each page's look for the controls. The colours are in styles/ui.css; every other page is `gold`. */
const PAGE_THEMES = [
    ['/portal', 'portal'],
    ['/anweshapass', 'passes'],
    ['/userRegister', 'signup'],
    ['/profile', 'profile'],
    ['/workshops', 'workshop'],
    ['/accommodation', 'accommodation'],
    ['/contact', 'contact'],
    ['/ca-', 'ambassador'],
    ['/social-icon', 'ambassador'],
    ['/complete-profile', 'auth'],
    ['/event-registration', 'auth'],
    ['/newRegistrationPageRoute', 'multicity'],
    ['/multicity', 'multicity'],
]

/** Popups are drawn at the end of the page, outside the styles around the field, so they carry the theme themselves. */
export const useUiTheme = (theme) => {
    const path = useRouter()?.pathname || ''
    return (
        theme ||
        PAGE_THEMES.find(([start]) => path.startsWith(start))?.[1] ||
        'gold'
    )
}
