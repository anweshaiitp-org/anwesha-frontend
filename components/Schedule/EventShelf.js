import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { festStyles } from '../FestPage'
import { publicImage } from '../../lib/publicImage'
import styles from './EventShelf.module.css'

const COVERS = ['#17b3bd', '#ff5fa8', '#ffa31a', '#c79bf2']

/** Events that have no place in the timetable, as posters. `status` is the short label on each of them. */
export default function EventShelf({ id, heading, note, status, items }) {
    if (items.length === 0) return null
    return (
        <section
            className={styles.shelf}
            data-few={items.length <= 2 || undefined}
            aria-labelledby={id}
        >
            <header>
                <h2 id={id} className={festStyles.title}>
                    {heading}
                </h2>
                {note && <p>{note}</p>}
            </header>
            <ul>
                {items.map((item, i) => (
                    <li key={item.id}>
                        <Link href={item.href} className={styles.card}>
                            <span
                                className={styles.art}
                                style={{
                                    '--cover': COVERS[i % COVERS.length],
                                }}
                            >
                                {item.poster ? (
                                    <Image
                                        src={publicImage(item.poster, 'c_limit,w_600,f_auto,q_auto')}
                                        alt=""
                                        fill
                                        // Cloudinary resizes these, so Vercel's optimizer is not needed.
                                        unoptimized
                                    />
                                ) : (
                                    <b aria-hidden="true">{item.title}</b>
                                )}
                                <em>{item.note || status}</em>
                            </span>
                            <span className={styles.text}>
                                <strong>{item.title}</strong>
                                <span>{item.by || item.category}</span>
                                <ArrowUpRight size={22} aria-hidden="true" />
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
