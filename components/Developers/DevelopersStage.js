import { useMemo, useRef } from 'react'
import Orbit from './Orbit'
import Pit from './Pit'
import { peopleFrom } from './people'
import styles from './Developers.module.css'

export default function DevelopersStage({ members }) {
    const orbitRef = useRef(null)
    const people = useMemo(() => peopleFrom(members), [members])

    const meet = (index) => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        orbitRef.current?.bringToFront(index)
    }

    return (
        <div className={styles.page}>
            <Orbit ref={orbitRef} people={people} />
            <Pit people={people} onPick={meet} />
        </div>
    )
}
