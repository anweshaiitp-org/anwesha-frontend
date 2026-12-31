import Seo from '../components/Seo'
import { MarbleButton, SectionFrameMarks } from '../components/Home/shared/HomePrimitives'

export default function MerchandisePage() {
    return (
        <>
            <Seo
                title="Official Merchandise | Anwesha 2027, IIT Patna"
                description="Official merchandise of Anwesha 2027, the annual socio-cultural festival of IIT Patna. Orders are not open at the moment."
                path="/merch"
            />

            <main
                className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-6 pb-20 pt-28 text-white"
                style={{
                    background:
                        'linear-gradient(180deg, #06060b 0%, #1a0c0c 26%, #2b110d 78%, #160807 100%)',
                }}
            >
                {/* Risen halftone sun glow matching the Home Merchandise section */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(78vw,780px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(120, 22, 6, 0.45) 27%, transparent 30%) 0 0 / 13px 13px, linear-gradient(180deg, #ee3d1c 0%, #f8701c 46%, #ffb32c 100%)',
                        boxShadow: '0 0 130px 20px rgba(246, 104, 28, 0.3)',
                        WebkitMaskImage:
                            'radial-gradient(circle, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 48%, transparent 74%)',
                        maskImage:
                            'radial-gradient(circle, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 48%, transparent 74%)',
                    }}
                />

                <SectionFrameMarks />

                <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
                    <p
                        className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-[#ffd9a0] sm:text-base"
                        style={{ fontFamily: "'Cinzel', serif" }}
                    >
                        Official Merchandise
                    </p>

                    <h1
                        className="text-4xl font-normal uppercase leading-[1.06] tracking-tight text-[#fff3df] sm:text-6xl"
                        style={{ fontFamily: "'DM Serif Display', serif" }}
                    >
                        Currently Not Accepting Merchandise Orders
                    </h1>

                    <p
                        className="mt-5 max-w-xl text-lg leading-relaxed text-[#f6e9dc] sm:text-xl"
                        style={{ fontFamily: "'Lisu Bosa', 'Cormorant Garamond', serif" }}
                    >
                        We will be back soon with the latest official Anwesha collection.
                    </p>

                    <div className="mt-10">
                        <MarbleButton href="/" size="lg">
                            HOME PAGE
                        </MarbleButton>
                    </div>
                </div>
            </main>
        </>
    )
}
