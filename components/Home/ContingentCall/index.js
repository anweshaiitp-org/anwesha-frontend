import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { TEAM_SIZE } from '../../../lib/fest'
import styles from './ContingentCall.module.css'

const INK = '#1c1119'
const RED = '#84231d'
const PINK = '#5e1a33'
const PAPER = '#94705a'
const TEAL = '#17454d'
const FLAG = '#b02a1f'
const CREAM = '#f6e6d3'

// Fourteen members in two rows, the leader is drawn after them: [x, height, colour, arms up]
const BACK = [
    [70, 178, RED, false],
    [142, 192, INK, true],
    [214, 172, PAPER, false],
    [286, 196, TEAL, false],
    [358, 180, INK, true],
    [430, 190, PINK, false],
    [502, 174, PAPER, false],
]
const FRONT = [
    [34, 130, INK, false],
    [106, 142, PAPER, true],
    [178, 126, PINK, false],
    [250, 144, INK, false],
    [322, 128, RED, true],
    [394, 142, PAPER, false],
    [466, 130, TEAL, false],
]

function Person({ x, height, colour, up, order }) {
    return (
        <g transform={`translate(${x} ${300 - height})`}>
            <g
                className={styles.person}
                style={{ '--i': order }}
                fill={colour}
                stroke={colour}
            >
                <circle cx="0" cy="18" r="17" stroke="none" />
                {/* Runs past the bottom edge so a jump never shows a gap */}
                <path
                    d="M-29 320V68a27 27 0 0 1 27-27h4a27 27 0 0 1 27 27V320Z"
                    stroke="none"
                />
                {up && (
                    <path
                        d="M-22 64L-38 14M22 64L38 14"
                        fill="none"
                        strokeWidth="13"
                        strokeLinecap="round"
                    />
                )}
            </g>
        </g>
    )
}

function Contingent() {
    return (
        <svg className={styles.crowd} viewBox="0 0 640 300" aria-hidden="true">
            {BACK.map(([x, height, colour, up], i) => (
                <Person
                    key={x}
                    x={x}
                    height={height}
                    colour={colour}
                    up={up}
                    order={i * 2 + 1}
                />
            ))}
            {FRONT.map(([x, height, colour, up], i) => (
                <Person
                    key={x}
                    x={x}
                    height={height}
                    colour={colour}
                    up={up}
                    order={i * 2}
                />
            ))}
            {/* The leader, with the college flag */}
            <g className={styles.person} style={{ '--i': 14 }}>
                <path
                    d="M610 330V22"
                    stroke={INK}
                    strokeWidth="8"
                    strokeLinecap="round"
                />
                <g className={styles.flag}>
                    <path
                        d="M606 26C560 8 520 44 440 24V112C520 132 560 96 606 114Z"
                        fill={FLAG}
                    />
                    <text
                        x="523"
                        y="68"
                        textAnchor="middle"
                        fill={CREAM}
                        className={styles.flagText}
                    >
                        <tspan x="523">Your</tspan>
                        <tspan x="523" dy="25">
                            college
                        </tspan>
                    </text>
                </g>
                <g fill={INK}>
                    <circle cx="560" cy="150" r="20" />
                    <path d="M526 340V208a31 31 0 0 1 31-31h6a31 31 0 0 1 31 31V340Z" />
                    <path
                        d="M582 206L610 168"
                        stroke={INK}
                        strokeWidth="15"
                        strokeLinecap="round"
                    />
                </g>
            </g>
        </svg>
    )
}

/** Invitation under the passes banner. Opens the contingent section of the passes page. */
export default function ContingentCall() {
    return (
        <section className={styles.wrap} aria-labelledby="contingent-title">
            <div className={styles.row}>
                <div className={styles.copy}>
                    <h2 id="contingent-title" className={styles.title}>
                        Coming with your college?
                    </h2>
                    <p className={styles.text}>
                        Bring {TEAM_SIZE.CONTINGENT.min} or more people and
                        register together as a contingent.
                    </p>
                    <Link href="/anweshapass#teams" className={styles.button}>
                        Register as contingent
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                </div>
                <Contingent />
            </div>
        </section>
    )
}
