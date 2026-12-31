import { useEffect } from 'react'
import { prefersStill } from '../Profile/redesign/motion'

/**
 * Runs the animations of a [data-zone] only while it is on screen (`data-live`), and leans every [data-tilt]
 * towards the mouse through `--rx` and `--ry`. In a [data-sound] row, `--x` is the bar under the pointer.
 */
export function useLively(rootRef) {
    useEffect(() => {
        if (prefersStill()) return
        const root = rootRef.current
        const screen = new IntersectionObserver((entries) =>
            entries.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-live', isIntersecting))
        )
        root.querySelectorAll('[data-zone]').forEach((zone) => screen.observe(zone))

        const cards = [...root.querySelectorAll('[data-tilt]')]
        const lean = (event) => {
            if (event.pointerType !== 'mouse') return
            const card = event.currentTarget
            const box = card.getBoundingClientRect()
            card.style.setProperty('--ry', `${(((event.clientX - box.left) / box.width - 0.5) * 12).toFixed(1)}deg`)
            card.style.setProperty('--rx', `${((0.5 - (event.clientY - box.top) / box.height) * 12).toFixed(1)}deg`)
        }
        const rest = ({ currentTarget }) => {
            currentTarget.style.removeProperty('--rx')
            currentTarget.style.removeProperty('--ry')
        }
        cards.forEach((card) => {
            card.addEventListener('pointermove', lean)
            card.addEventListener('pointerleave', rest)
        })
        const sound = root.querySelector('[data-sound]')
        const play = (event) => {
            const box = sound.getBoundingClientRect()
            sound.style.setProperty('--x', (((event.clientX - box.left) / box.width) * sound.dataset.sound).toFixed(1))
        }
        const hush = () => sound.style.removeProperty('--x')
        sound.addEventListener('pointermove', play)
        sound.addEventListener('pointerleave', hush)
        return () => {
            sound.removeEventListener('pointermove', play)
            sound.removeEventListener('pointerleave', hush)
            screen.disconnect()
            cards.forEach((card) => {
                card.removeEventListener('pointermove', lean)
                card.removeEventListener('pointerleave', rest)
            })
        }
    }, [rootRef])
}
