import legal from '../../styles/legal-document.module.css'

/** A section in one of the Terms page's settings (card, ledger, file, letter, bare). `children` is the text. */
export default function AboutSection({ id, look, heading, active, children }) {
    return (
        <section
            id={id}
            data-section
            data-active={active === id || undefined}
            className={`${legal.section} ${legal[look]}`}
            aria-labelledby={`${id}-title`}
        >
            <div className={legal.sheet}>
                <div className={legal.sectionHead}>
                    <h2 id={`${id}-title`}>{heading}</h2>
                </div>
                <div className={legal.prose} data-body>
                    {children}
                </div>
            </div>
        </section>
    )
}
