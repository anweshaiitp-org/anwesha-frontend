/**
 * Magnetic hover: the element leans towards a mouse. It only sets two CSS variables; the
 * stylesheet turns them into `translate`, and ignores them when motion is reduced.
 */
const PULL = 0.22

export const magnetic = {
    onPointerMove(e) {
        if (e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--mag-x', `${((e.clientX - r.left - r.width / 2) * PULL).toFixed(1)}px`)
        e.currentTarget.style.setProperty('--mag-y', `${((e.clientY - r.top - r.height / 2) * PULL * 1.4).toFixed(1)}px`)
    },
    onPointerLeave(e) {
        e.currentTarget.style.removeProperty('--mag-x')
        e.currentTarget.style.removeProperty('--mag-y')
    },
}
