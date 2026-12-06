import { useId, useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { PASS_COPY, PASS_TIERS, PASS_VALID_DAYS, describeDays, formatINR, passName } from '../../lib/fest'
import { SectionIntro } from '../Fest/festive'
import { cx } from '../Fest/ui'
import { validDaysOf } from './DayCoverage'

const tierLines = (fest) => {
    if (fest.passesLive) {
        return fest.passes.map((pass) => ({
            key: pass.tier,
            text: `${passName(pass.tier, pass.label)} (${formatINR(pass.price)}): ${describeDays(validDaysOf(pass))}`,
        }))
    }
    return PASS_TIERS.map((tier) => ({ key: tier, text: `${PASS_COPY[tier].name}: ${describeDays(PASS_VALID_DAYS[tier])}` }))
}

const buildFaq = (fest) =>
    [
        {
            id: 'validity',
            question: 'Which days does each pass cover?',
            answer: (
                <>
                    <ul className="mb-2 list-disc space-y-1 pl-5">
                        {tierLines(fest).map((line) => (
                            <li key={line.key}>{line.text}</li>
                        ))}
                    </ul>
                    Your pass works only on the days it covers.
                </>
            ),
        },
        {
            id: 'stays',
            question: 'Can I book a stay without a pass?',
            answer: 'No. A stay is booked together with a fest pass, or added later if you already hold one. Every stay covers all 3 days at one flat price: Basic is a shared hall and Pro is a two-bed room, both separate for men and women. Beds are allotted by gender, so your profile must say Male or Female.',
        },
        fest.requireAadhar && {
            id: 'aadhaar',
            question: 'Do I need my Aadhaar card?',
            answer: 'Yes. Upload your Aadhaar card once (PDF, PNG or JPEG, up to 5 MB) before checkout. It is used to verify you at entry.',
        },
        {
            id: 'gate',
            question: 'How do I get in at the gate?',
            answer: 'Show the QR code from your profile along with your college ID. Your pass is valid only on the days it covers, so scans on any other day are declined.',
        },
        {
            id: 'refunds',
            question: 'Can I cancel or get a refund?',
            answer: (
                <>
                    Refunds are handled manually by the Anwesha team. If something went wrong with a payment or booking,{' '}
                    <Link href="/contact" className="font-semibold text-[#e7c165] underline underline-offset-2">
                        contact us
                    </Link>{' '}
                    with your booking ID.
                </>
            ),
        },
        {
            id: 'pay-later',
            question: 'Our contingent chose pay later. Can we still enter?',
            answer: 'Yes. Pay-later passes work at the gate on their valid days and show a small Pay later tag in your profile. Your college settles the payment with the fest team.',
        },
        {
            id: 'coupons',
            question: 'Do groups get a discount?',
            answer: 'Group links can come with a college coupon that is taken off the group total. Ask for one when you request your group link.',
        },
    ].filter(Boolean)

function FaqItem({ item, open, onToggle }) {
    const baseId = useId()
    const buttonId = `${baseId}-q`
    const panelId = `${baseId}-a`
    return (
        <li className="border-b border-white/10 last:border-b-0">
            <h3>
                <button
                    id={buttonId}
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={onToggle}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-[#f3ecf7] transition hover:text-[#F2E279] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#e7c165] sm:px-6"
                >
                    {item.question}
                    <ChevronDown
                        size={20}
                        aria-hidden="true"
                        className={cx('shrink-0 text-[#e7c165] motion-safe:transition-transform motion-safe:duration-300', open && 'rotate-180')}
                    />
                </button>
            </h3>
            <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={cx(
                    'grid motion-safe:transition-[grid-template-rows,visibility] motion-safe:duration-300',
                    open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
                )}
            >
                <div className="overflow-hidden">
                    <div className="px-5 pb-5 text-sm leading-relaxed text-[#c3b5cd] sm:px-6">{item.answer}</div>
                </div>
            </div>
        </li>
    )
}

export default function PassesFaq({ fest }) {
    const [openIds, setOpenIds] = useState(() => new Set(['validity']))
    const items = buildFaq(fest)

    const toggle = (id) =>
        setOpenIds((current) => {
            const next = new Set(current)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })

    return (
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-28">
            <SectionIntro id="faq-title" eyebrow="Good to know" title="Frequently asked questions" />
            <ul className="overflow-hidden rounded-2xl border border-[rgba(231,193,101,0.22)] bg-[#1c1023]">
                {items.map((item) => (
                    <FaqItem key={item.id} item={item} open={openIds.has(item.id)} onToggle={() => toggle(item.id)} />
                ))}
            </ul>
        </section>
    )
}
