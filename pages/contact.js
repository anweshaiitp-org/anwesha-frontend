import React, { useRef, useState } from 'react'
import Seo from '../components/Seo'
import emailjs from '@emailjs/browser'
import { CreditCard, Mail, MapPin, Phone } from 'lucide-react'
import { toast } from 'react-toastify'
import Form from '../components/ui/form'
import page from '../styles/legal-document.module.css'
import styles from '../styles/contact.module.css'

const CONTACT_EMAIL = 'dev.anweshaiitp@gmail.com'

const REACH = [
    { label: 'Email', value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, Icon: Mail },
    { label: 'Technical', value: '+91 87894 45978', href: 'tel:+918789445978', Icon: Phone },
    { label: 'Payments', value: '+91 84679 89069', href: 'tel:+918467989069', Icon: CreditCard },
    { label: 'Office', value: 'Anwesha Office, IIT Patna, Bihta, Patna - 801106', Icon: MapPin },
]

/** The team works from the spreadsheet, so the message goes there as well as to the inbox. */
const saveMessage = async (form) => {
    const data = new FormData(form)
    const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: data.get('user_name'),
            email: data.get('user_email'),
            phone: data.get('user_number'),
            message: data.get('message'),
        }),
    })
    if (!response.ok) throw new Error(`Saving failed with ${response.status}`)
}

const Contact = () => {
    const form = useRef(null)
    const [sending, setSending] = useState(false)

    const sendEmail = async (e) => {
        e.preventDefault()
        if (sending) return
        setSending(true)

        try {
            // Either way the team has it. Only when both fail does the sender have to try something else
            await Promise.any([
                saveMessage(form.current),
                emailjs.sendForm(
                    'service_3ngn78q',
                    'template_w3widbd',
                    form.current,
                    'NDeri4iyFqfZH9rNw'
                ),
            ])
            form.current?.reset()
            toast.success('Message sent successfully!')
        } catch (error) {
            console.error(error?.errors || error)
            toast.error(
                `Your message could not be sent. Please email ${CONTACT_EMAIL} instead.`
            )
        } finally {
            setSending(false)
        }
    }

    return (
        <>
            <Seo
                title="Contact Us | Anwesha 2027, IIT Patna"
                description="Questions about Anwesha 2027 at IIT Patna? Write to the team or call us."
                path="/contact"
            />

            <div className={`${page.page} ${page.rulebook} ${styles.page}`}>
                <header className={styles.top}>
                    <h1>
                        Contact <span>Us</span>
                    </h1>
                    <p>
                        Not sure about something? The team at Anwesha, IIT Patna
                        is here to listen and help you out.
                    </p>
                </header>

                <div className={`${page.body} ${styles.body}`}>
                    <aside className={styles.reach} aria-labelledby="reach-us">
                        <h2 id="reach-us">Reach us</h2>
                        <dl>
                            {REACH.map(({ label, value, href, Icon }) => (
                                <div key={label}>
                                    <dt>
                                        <Icon size={18} aria-hidden="true" />
                                        {label}
                                    </dt>
                                    <dd>
                                        {href ? (
                                            <a href={href}>{value}</a>
                                        ) : (
                                            value
                                        )}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </aside>

                    <main className={`${page.article} ${page.group}`}>
                        <p className={page.ribbon}>
                            <span>We&#39;d love to hear from you</span>
                        </p>
                        <section
                            className={`${page.section} ${page.card}`}
                            data-active
                            aria-labelledby="write-to-us"
                        >
                            <div className={page.sheet}>
                                <div className={page.sectionHead}>
                                    <span className={styles.mark}>
                                        <Mail size={28} aria-hidden="true" />
                                    </span>
                                    <h2 id="write-to-us">Write to us</h2>
                                </div>
                                <Form ref={form} onSubmit={sendEmail} className={styles.form}>
                                    <label className={styles.field}>
                                        <span>Name</span>
                                        <input
                                            type="text"
                                            name="user_name"
                                            placeholder="Enter your name"
                                            autoComplete="name"
                                            required
                                        />
                                    </label>

                                    <div className={styles.row}>
                                        <label className={styles.field}>
                                            <span>Email ID</span>
                                            <input
                                                type="email"
                                                name="user_email"
                                                placeholder="Enter your email address"
                                                autoComplete="email"
                                                required
                                            />
                                        </label>
                                        <label className={styles.field}>
                                            <span>Phone Number</span>
                                            <input
                                                type="tel"
                                                name="user_number"
                                                placeholder="Enter your phone number"
                                                autoComplete="tel"
                                                maxLength={30}
                                            />
                                        </label>
                                    </div>

                                    <label className={styles.field}>
                                        <span>Your Message</span>
                                        <textarea
                                            name="message"
                                            placeholder="Type your message here"
                                            maxLength={5000}
                                            required
                                        />
                                    </label>

                                    <button
                                        type="submit"
                                        className={styles.submit}
                                        disabled={sending}
                                    >
                                        {sending ? 'Sending…' : 'Send message'}
                                    </button>
                                </Form>
                            </div>
                        </section>
                    </main>
                </div>
            </div>
        </>
    )
}

export default Contact
