import { useId, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { TEAM_SIZE } from '../../lib/fest'
import useStageIn from './useStageIn'
import styles from './Passes.module.css'

const contact = (
    <Link href="/contact" className={styles.textLink}>
        contact us
    </Link>
)

const buildFaq = (fest) =>
    [
        {
            id: 'validity',
            question: 'What does the pass include?',
            answer: `The 3-Day Pronite Pass${fest.withStay ? ', accommodation for all three nights and food' : ', for all three Pronite nights'}. You do not pay again for Pronite entry.`,
        },
        fest.withStay && {
            id: 'stays',
            question: 'Can I buy only the pass or only the accommodation?',
            answer: 'No. It is one package at one fee. Beds are separate for men and women, so your profile must say Male or Female.',
        },
        {
            id: 'friends',
            question: 'Can I pay for my friends too?',
            answer: fest.hasGroups
                ? 'Yes. Log in, add up to 9 teammates by their email or Anwesha ID, and pay for everyone in one payment. Each of them needs an Anwesha account. Without logging in you can book for yourself only.'
                : `If you are ${TEAM_SIZE.GROUP.min} or more people, send a group request on this page. Our team contacts you about the price and the payment. Smaller groups book one pass per person.`,
        },
        fest.requireAadhar && {
            id: 'documents',
            question: 'Which documents do I need?',
            answer: 'Your Aadhaar card and your college ID. If you log in, you upload both after the payment. If you fill in your details without logging in, you add them in the form. Our team checks them before your ticket is released. In a group, everyone uploads their own.',
        },
        {
            id: 'gate',
            question: 'How do I get in at the gate?',
            answer: 'Show the QR code on your Anwesha ticket and carry your original Aadhaar card and college ID card. Soft copies are not allowed for campus entry. Your ticket is emailed to you and shows in your profile once your ID is verified and tickets are released.',
        },
        {
            id: 'size',
            question: 'What is the difference between a group and a contingent?',
            answer: `${fest.hasGroups ? 'A group is 2 to 10 people who pay together on this page.' : `A group is ${TEAM_SIZE.GROUP.min} or more people who come together, and starts with a request on this page.`} A contingent is a college delegation of at least ${TEAM_SIZE.CONTINGENT.min} members, counting the leader, and starts with a request to the Anwesha team.`,
        },
        {
            id: 'team-payment',
            question: 'How does a contingent pay?',
            answer: 'A contingent does not pay on the website. Its passes work at the gate, and the college settles the payment with the Anwesha team.',
        },
        {
            id: 'refunds',
            question: 'Can I cancel or get a refund?',
            answer: <>The Anwesha team handles refunds by hand. If something went wrong with a payment or booking, {contact} with your booking ID.</>,
        },
    ].filter(Boolean)

function FaqItem({ item, open, onToggle }) {
    const baseId = useId()
    const reduce = useReducedMotion()
    return (
        <li data-faq-item>
            <h3>
                <button id={`${baseId}-q`} type="button" aria-expanded={open} aria-controls={`${baseId}-a`} onClick={onToggle}>
                    {item.question}
                    <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: reduce ? 0 : 0.25 }} aria-hidden="true">
                        <Plus size={22} />
                    </motion.span>
                </button>
            </h3>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        id={`${baseId}-a`}
                        role="region"
                        aria-labelledby={`${baseId}-q`}
                        className={styles.answer}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <p>{item.answer}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </li>
    )
}

export default function PassesFaq({ fest }) {
    const sectionRef = useRef(null)
    const [openId, setOpenId] = useState('validity')

    useStageIn(sectionRef, (tl) => {
        tl.from('[data-faq-head]', { y: 24, autoAlpha: 0 }, 0).from('[data-faq-item]', { x: 40, autoAlpha: 0, stagger: 0.07, duration: 0.5 }, 0.15)
    })

    return (
        <section ref={sectionRef} id="faq" aria-labelledby="faq-title" className={styles.faq}>
            <div className={styles.faqInner}>
                <header data-faq-head>
                    <h2 id="faq-title" className={styles.heading}>
                        Good to know
                    </h2>
                    <p>
                        Still stuck? Just {contact}.
                    </p>
                </header>
                <ul className={styles.faqList}>
                    {buildFaq(fest).map((item) => (
                        <FaqItem key={item.id} item={item} open={openId === item.id} onToggle={() => setOpenId((current) => (current === item.id ? '' : item.id))} />
                    ))}
                </ul>
            </div>
        </section>
    )
}
