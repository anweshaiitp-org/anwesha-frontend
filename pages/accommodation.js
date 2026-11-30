import React, { useState, useEffect, useContext } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { AuthContext } from '../components/authContext'
import MyAccommodation from '../components/Accommodation/MyAccommodation'
import { motion, useReducedMotion } from 'framer-motion'
import { api } from '../lib/api'

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */
const css = `
.ac-page {
    position: relative;
    min-height: 100vh;
    background: #050508;
    color: #ffffff;
    overflow-x: hidden;
    isolation: isolate;
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}

/* ambient starry purple light matching backdrop2_home.png and AccommodationSection.js */
.ac-page::before {
    content: '';
    position: absolute;
    top: -160px;
    left: 50%;
    width: min(1200px, 140%);
    height: 760px;
    transform: translateX(-50%);
    background:
        radial-gradient(ellipse at 50% 30%, rgba(147, 51, 234, 0.14), transparent 65%),
        radial-gradient(ellipse at 20% 55%, rgba(255, 255, 255, 0.05), transparent 60%);
    filter: blur(25px);
    pointer-events: none;
    z-index: -1;
}

/* ---------- hero ---------- */
.ac-hero {
    text-align: center;
    padding: clamp(72px, 10vw, 120px) 20px clamp(36px, 5vw, 64px);
}

.ac-hero h1 {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    font-size: clamp(40px, 6.4vw, 76px);
    line-height: 1.04;
    letter-spacing: -0.01em;
    margin: 0 0 18px;
    color: #ffffff;
    text-wrap: balance;
}

.ac-hero p {
    font-family: 'Cormorant Garamond', serif;
    font-size: clamp(19px, 2.3vw, 26px);
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.85);
    max-width: 640px;
    margin: 0 auto;
}

.ac-hero-rule {
    width: 84px;
    height: 2px;
    border: 0;
    margin: 30px auto 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
}

/* ---------- layout ---------- */
.ac-main {
    max-width: 1120px;
    margin: 0 auto;
    padding: 0 clamp(20px, 4vw, 40px) 110px;
}

.ac-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
    gap: clamp(36px, 6vw, 88px);
    align-items: start;
}

.ac-aside {
    position: sticky;
    top: 28px;
    display: flex;
    flex-direction: column;
    gap: 44px;
}

/* ---------- notices ---------- */
.ac-login {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
    margin: 0 0 44px;
    padding: 24px 28px;
    border-radius: 16px;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02));
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
}

.ac-login h3 {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    color: #ffffff;
    font-size: 24px;
    margin: 0 0 4px;
}

.ac-login p {
    font-family: 'Cormorant Garamond', serif;
    font-size: 19px;
    color: rgba(255, 255, 255, 0.75);
    margin: 0;
}

.ac-error {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin: 0 0 30px;
    padding: 14px 18px;
    border-radius: 12px;
    background: rgba(231, 76, 60, 0.12);
    border: 1px solid rgba(231, 76, 60, 0.3);
    box-shadow: inset 3px 0 0 #e74c3c;
    color: #ffb3a9;
    font-size: 15px;
    line-height: 1.5;
}

/* ---------- form ---------- */
.ac-form-head h2 {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    font-size: clamp(30px, 3.4vw, 40px);
    margin: 0 0 8px;
    color: #ffffff;
}

.ac-form-head p {
    font-family: 'Cormorant Garamond', serif;
    font-size: 20px;
    color: rgba(255, 255, 255, 0.7);
    margin: 0 0 8px;
}

.ac-section {
    padding: 34px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.ac-section-title {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    font-size: 22px;
    color: #ffffff;
    margin: 0;
}

.ac-label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
}

.ac-hint {
    display: block;
    margin-top: 7px;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.55);
    line-height: 1.5;
}

.ac-input {
    width: 100%;
    box-sizing: border-box;
    padding: 13px 15px;
    font: inherit;
    font-size: 15px;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 12px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.ac-input::placeholder { color: rgba(255, 255, 255, 0.4); }

.ac-input:hover { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.25); }

.ac-input:focus {
    outline: none;
    background: rgba(255, 255, 255, 0.08);
    border-color: #ffffff;
    box-shadow: 0 0 0 4px rgba(147, 51, 234, 0.25);
}

.ac-input[type='date'] { color-scheme: dark; }

textarea.ac-input { resize: vertical; min-height: 96px; line-height: 1.5; }

.ac-row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
}

/* add member row */
.ac-add-row { display: flex; gap: 10px; }

.ac-btn-ghost {
    flex: none;
    padding: 0 20px;
    font: inherit;
    font-weight: 600;
    font-size: 15px;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 11px;
    cursor: pointer;
    transition: background 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.ac-btn-ghost:hover {
    background: rgba(255, 255, 255, 0.16);
    border-color: rgba(255, 255, 255, 0.45);
}

.ac-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }

.ac-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px 6px 13px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}

.ac-chip button {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    color: #ffb0a6;
    background: rgba(255, 255, 255, 0.08);
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    transition: background 0.2s ease;
}

.ac-chip button:hover { background: rgba(231, 76, 60, 0.4); }

/* stepper */
.ac-stepper {
    display: flex;
    align-items: stretch;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 11px;
    overflow: hidden;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.ac-stepper:focus-within {
    border-color: #ffffff;
    box-shadow: 0 0 0 4px rgba(147, 51, 234, 0.25);
}

.ac-stepper button {
    flex: none;
    width: 46px;
    font-size: 20px;
    color: #ffffff;
    background: transparent;
    border: 0;
    cursor: pointer;
    transition: background 0.2s ease;
}

.ac-stepper button:hover { background: rgba(255, 255, 255, 0.12); }

.ac-stepper input {
    flex: 1;
    min-width: 0;
    width: 100%;
    padding: 13px 0;
    text-align: center;
    font: inherit;
    font-size: 16px;
    font-weight: 600;
    color: #ffffff;
    background: transparent;
    border: 0;
    -moz-appearance: textfield;
}

.ac-stepper input:focus { outline: none; }
.ac-stepper input::-webkit-outer-spin-button,
.ac-stepper input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }

.ac-mismatch {
    margin: 0;
    font-size: 14px;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.08);
    padding: 10px 14px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.15);
}

/* gender selector */
.ac-gender-group {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
}

.ac-gender-option {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 18px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 12px;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    user-select: none;
}

.ac-gender-option:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.35);
}

.ac-gender-option.selected {
    background: rgba(147, 51, 234, 0.16);
    border-color: #ffffff;
    box-shadow: 0 0 0 1px #ffffff, 0 0 0 4px rgba(147, 51, 234, 0.25);
}

.ac-gender-option input[type='radio'] {
    width: 18px;
    height: 18px;
    accent-color: #ffffff;
    cursor: pointer;
    margin: 0;
}

.ac-gender-label {
    font-size: 15px;
    font-weight: 600;
    color: #ffffff;
}

/* switch */
.ac-switch {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 16px 18px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease;
}

.ac-switch:hover {
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(255, 255, 255, 0.2);
}

.ac-switch-text strong {
    display: block;
    font-size: 15px;
    font-weight: 600;
    color: #ffffff;
}

.ac-switch-text span {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
}

.ac-switch input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
}

.ac-track {
    position: relative;
    flex: none;
    width: 48px;
    height: 28px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    transition: background 0.25s ease;
}

.ac-track::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.ac-switch input:checked + .ac-track { background: #ffffff; }
.ac-switch input:checked + .ac-track::after { transform: translateX(20px); background: #050508; }
.ac-switch input:focus-visible + .ac-track { outline: 2px solid #ffffff; outline-offset: 3px; }

/* primary button */
.ac-btn-primary {
    width: 100%;
    padding: 16px 28px;
    font: inherit;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #000000;
    background: #ffffff;
    border: 0;
    border-radius: 12px;
    cursor: pointer;
    box-shadow: 0 6px 25px rgba(255, 255, 255, 0.25);
    transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
    margin-top: 10px;
}

.ac-btn-primary:hover:not(:disabled) {
    transform: translateY(-2px);
    background: #f0f0f0;
    box-shadow: 0 10px 32px rgba(255, 255, 255, 0.35);
}

.ac-btn-primary:disabled { cursor: not-allowed; opacity: 0.55; }

.ac-btn-primary.ac-inline { width: auto; padding: 12px 28px; font-size: 16px; }

.ac-btn-outline {
    padding: 12px 26px;
    font: inherit;
    font-size: 16px;
    color: #ffffff;
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.28);
    border-radius: 12px;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease;
}

.ac-btn-outline:hover { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.5); }

.ac-page button:focus-visible,
.ac-page a:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

/* ---------- aside ---------- */
.ac-aside h3 {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    font-size: 24px;
    color: #ffffff;
    margin: 0 0 14px;
}

.ac-summary { margin: 0; padding: 0; list-style: none; }

.ac-summary li {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 13px 0;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.14);
    font-size: 15px;
}

.ac-summary li span:first-child { color: rgba(255, 255, 255, 0.6); }
.ac-summary li span:last-child { color: #ffffff; font-weight: 600; text-align: right; }

.ac-feature-list { list-style: none; margin: 0; padding: 0; }

.ac-feature-list li {
    display: grid;
    grid-template-columns: 40px 1fr;
    gap: 14px;
    align-items: start;
    padding: 15px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.ac-feature-list li:first-child { border-top: 1px solid rgba(255, 255, 255, 0.2); }
.ac-feature-list li:last-child { border-bottom-color: rgba(255, 255, 255, 0.2); }

.ac-ico {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.03) 70%);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}

.ac-feature-list strong { display: block; color: #ffffff; font-size: 15px; font-weight: 600; margin-bottom: 2px; }
.ac-feature-list span.ac-desc { color: rgba(255, 255, 255, 0.65); font-size: 14px; line-height: 1.5; }

.ac-rules { list-style: none; margin: 0; padding: 0; }

.ac-rules li {
    position: relative;
    padding: 0 0 14px 28px;
    font-family: 'Cormorant Garamond', serif;
    font-size: 19px;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.85);
}

.ac-rules li::before {
    content: '';
    position: absolute;
    left: 2px;
    top: 7px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.15);
}

/* ---------- success ---------- */
.ac-success {
    max-width: 640px;
    margin: 0 auto;
    text-align: center;
}

.ac-check {
    width: 84px;
    height: 84px;
    margin: 0 auto 26px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: #6fdc8c;
    background: radial-gradient(circle at 30% 25%, rgba(76, 175, 80, 0.3), rgba(76, 175, 80, 0.06) 70%);
    box-shadow: inset 0 0 0 1px rgba(111, 220, 140, 0.4), 0 0 60px rgba(76, 175, 80, 0.25);
}

.ac-success h2 {
    font-family: 'DM Serif Display', serif;
    font-weight: 400;
    font-size: clamp(32px, 4.4vw, 46px);
    margin: 0 0 12px;
    color: #ffffff;
}

.ac-success > p {
    font-family: 'Cormorant Garamond', serif;
    font-size: 21px;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.75);
    margin: 0 auto 36px;
    max-width: 48ch;
}

.ac-receipt {
    text-align: left;
    margin: 0 auto 36px;
    padding: 8px 28px;
    border-radius: 18px;
    background: linear-gradient(160deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02));
    border: 1px solid rgba(255, 255, 255, 0.15);
    box-shadow: 0 15px 40px rgba(0, 0, 0, 0.4);
}

.ac-receipt .ac-summary li { padding: 16px 0; }
.ac-receipt .ac-summary li:last-child { border-bottom: 0; }

.ac-pill {
    display: inline-block;
    padding: 3px 12px;
    font-size: 13px;
    font-weight: 700;
    color: #7cc4ff;
    background: rgba(33, 150, 243, 0.14);
    border-radius: 999px;
}

.ac-actions { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; }

/* ---------- responsive ---------- */
@media (max-width: 900px) {
    .ac-grid { grid-template-columns: 1fr; gap: 56px; }
    .ac-aside { position: static; }
}

@media (max-width: 520px) {
    .ac-row-2 { gap: 12px; }
    .ac-login { padding: 20px; }
    .ac-receipt { padding: 4px 18px; }
}

.ac-steps { list-style: none; margin: 22px 0 0; padding: 0; counter-reset: ac-step; }
.ac-steps li {
    position: relative;
    padding: 14px 0 14px 46px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.85);
    font-size: 15px;
    line-height: 1.55;
}
.ac-steps li::before {
    counter-increment: ac-step;
    content: counter(ac-step);
    position: absolute;
    left: 0;
    top: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    font-weight: 700;
    font-size: 14px;
}
.ac-steps strong { color: #ffffff; }

.ac-variants { display: grid; gap: 14px; margin: 28px 0; }
.ac-variant {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    padding: 18px 20px;
    border-radius: 16px;
    background: linear-gradient(160deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02));
    border: 1px solid rgba(255, 255, 255, 0.15);
}
.ac-variant h3 { margin: 0 0 4px; font-size: 18px; font-weight: 700; color: #ffffff; }
.ac-variant p { margin: 0; color: rgba(255, 255, 255, 0.7); font-size: 14px; }
.ac-variant .ac-price { font-size: 22px; font-weight: 800; color: #ffffff; }
.ac-beds { margin-top: 6px !important; font-size: 13px !important; color: #8ee6b0 !important; }
.ac-note {
    margin: 0 0 14px;
    padding: 14px 16px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: rgba(255, 255, 255, 0.8);
    font-size: 14px;
    line-height: 1.55;
}
.ac-note strong { color: #ffffff; }
.ac-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
.ac-cta a { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }

@media (prefers-reduced-motion: reduce) {
    .ac-page *, .ac-page *::before, .ac-page *::after {
        transition: none !important;
    }
}
`

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */
const ip = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
}

const BedIcon = () => (
    <svg {...ip}>
        <path d="M3 18V6" />
        <path d="M3 14h18v4" />
        <path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" />
        <circle cx="7" cy="11" r="1.6" />
    </svg>
)
const DiningIcon = () => (
    <svg {...ip}>
        <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3" />
        <path d="M7 11v10" />
        <path d="M17 3c-2 1.5-3 4-3 7h3v11" />
    </svg>
)
const ShieldIcon = () => (
    <svg {...ip}>
        <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
    </svg>
)
const PinIcon = () => (
    <svg {...ip}>
        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
    </svg>
)
const features = [
    { icon: <BedIcon />, title: 'Hostel stays', text: 'Clean, secure, separate stays for male and female attendees.' },
    { icon: <DiningIcon />, title: 'Dining', text: 'Wholesome campus mess meals are available during the fest.' },
    { icon: <ShieldIcon />, title: 'Campus security', text: 'Round-the-clock security and a hospitality helpdesk.' },
    { icon: <PinIcon />, title: 'Walk to every arena', text: 'Competition stages and lecture halls are minutes away.' },
]

const rules = [
    'Every guest needs a valid Anwesha 2027 fest pass.',
    'Carry a valid government photo ID or college ID card to the reporting desk.',
    'Your bed is confirmed as soon as your payment clears, and your room shows in your profile.',
    'Following IIT Patna campus rules is mandatory.',
]

const STAY_DETAILS = {
    BASIC: { name: 'Basic stay', summary: 'Shared common hall, separate for men and women' },
    PRO: { name: 'Pro stay', summary: 'Two-bed room' },
}

function StayVariants({ catalog, loading }) {
    if (loading) return <p className="ac-note">Checking availability…</p>
    const variants = catalog?.accommodation?.on_sale ? catalog.accommodation.variants || [] : []
    if (variants.length === 0) {
        return (
            <p className="ac-note">
                <strong>Stay booking opens soon.</strong> Once it opens, you can add a bed while buying your fest pass.
            </p>
        )
    }
    return (
        <div className="ac-variants">
            {variants.map((variant) => {
                const copy = STAY_DETAILS[variant.variant] || { name: variant.label, summary: '' }
                return (
                    <div key={variant.variant} className="ac-variant">
                        <div>
                            <h3>{copy.name}</h3>
                            <p>{copy.summary}{copy.summary ? ' · ' : ''}all 3 days</p>
                            <p className="ac-beds">
                                Beds left: {variant.available?.MALE ?? 0} for men · {variant.available?.FEMALE ?? 0} for women
                            </p>
                        </div>
                        <span className="ac-price">₹{Number(variant.price || 0).toLocaleString('en-IN')}</span>
                    </div>
                )
            })}
        </div>
    )
}

export default function AccommodationPage() {
    const router = useRouter()
    const authContext = useContext(AuthContext)
    const isAuth = authContext?.isAuth
    const reduce = useReducedMotion()
    const [catalog, setCatalog] = useState(null)
    const [catalogLoading, setCatalogLoading] = useState(true)

    useEffect(() => {
        let active = true
        api.get('/fest/catalog', { auth: false }).then((result) => {
            if (!active) return
            if (result.ok) setCatalog(result.data.catalog)
            setCatalogLoading(false)
        })
        return () => {
            active = false
        }
    }, [])

    const fadeUp = (delay = 0) => ({
        initial: reduce ? { opacity: 0 } : { opacity: 0, y: 22 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: reduce ? 0.2 : 0.7, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] },
    })

    return (
        <div className="ac-page">
            <style dangerouslySetInnerHTML={{ __html: css }} />
            <Head>
                <title>Accommodation | Anwesha 2027</title>
                <meta name="description" content="Book an on-campus stay at IIT Patna for Anwesha 2027 together with your fest pass." />
            </Head>

            <header className="ac-hero">
                <motion.h1 {...fadeUp(0)}>Fest Accommodation</motion.h1>
                <motion.p {...fadeUp(0.1)}>
                    Stay on campus at IIT Patna for all three days of Anwesha. Beds are now booked together with your fest pass.
                </motion.p>
                <motion.hr className="ac-hero-rule" {...fadeUp(0.2)} />
            </header>

            <main className="ac-main">
                {isAuth && (
                    <MyAccommodation
                        getAuthHeaders={authContext?.getAuthHeaders}
                        highlightId={typeof router.query.request === 'string' ? router.query.request : undefined}
                    />
                )}

                <div className="ac-grid">
                    <motion.div {...fadeUp(0.25)}>
                        <div className="ac-form-head">
                            <h2>How to book a bed</h2>
                            <p>There is no separate accommodation request any more. Add a stay while buying your pass and your bed is confirmed the moment payment clears.</p>
                        </div>

                        <ol className="ac-steps">
                            <li>
                                <strong>Pick a fest pass</strong> for 1, 2 or all 3 days.
                            </li>
                            <li>
                                <strong>Add a Basic or Pro stay.</strong> Every stay covers all 3 days at a flat price.
                            </li>
                            <li>
                                <strong>Pay online.</strong> Your stay and room number appear in your profile.
                            </li>
                        </ol>

                        <StayVariants catalog={catalog} loading={catalogLoading} />

                        <p className="ac-note">
                            <strong>Already have a pass?</strong> You can add a stay on its own from the passes page. Beds are allotted by gender, so make sure your profile says Male or Female.
                        </p>
                        <p className="ac-note">
                            <strong>Coming with your college contingent or a group?</strong> Your leader books passes and beds for everyone from their leader portal.
                        </p>

                        <div className="ac-cta">
                            <Link href="/passes" className="ac-btn-primary ac-inline">
                                Book pass and stay
                            </Link>
                            {!isAuth && (
                                <Link href={`/userLogin?callbackUrl=${encodeURIComponent('/passes')}`} className="ac-btn-outline">
                                    Sign in
                                </Link>
                            )}
                        </div>
                    </motion.div>

                    <motion.aside className="ac-aside" {...fadeUp(0.4)}>
                        <section aria-label="What is included">
                            <h3>What you get</h3>
                            <ul className="ac-feature-list">
                                {features.map((f) => (
                                    <li key={f.title}>
                                        <span className="ac-ico">{f.icon}</span>
                                        <div>
                                            <strong>{f.title}</strong>
                                            <span className="ac-desc">{f.text}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <section aria-label="Guidelines">
                            <h3>Before you arrive</h3>
                            <ul className="ac-rules">
                                {rules.map((r) => (
                                    <li key={r}>{r}</li>
                                ))}
                            </ul>
                        </section>
                    </motion.aside>
                </div>
            </main>
        </div>
    )
}
