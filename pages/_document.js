// pages/_document.js
import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://anwesha.iitp.ac.in/#website",
        "url": "https://anwesha.iitp.ac.in",
        "name": "Anwesha 2027",
        "alternateName": ["Anwesha", "Anwesha IIT Patna"],
        "description": "Annual Cultural Festival of Indian Institute of Technology Patna",
        "publisher": {
          "@id": "https://anwesha.iitp.ac.in/#organization"
        }
      },
      {
        "@type": "EducationalOrganization",
        "@id": "https://anwesha.iitp.ac.in/#organization",
        "name": "IIT Patna",
        "url": "https://www.iitp.ac.in",
        "logo": "https://anwesha.iitp.ac.in/newanweshalogo.svg?v=2027"
      }
    ]
  }

  return (
    <Html lang="en">
      <Head>
        {/* Every Google font of the site. Add new ones here: an @import in a CSS file makes the page wait once more. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Italiana&family=Cinzel+Decorative:wght@400;700;900&family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=DM+Serif+Display:ital@0;1&family=Instrument+Serif:ital@0;1&family=Jaro:opsz@6..72&family=Laila:wght@300;400;500;600;700&family=Lisu+Bosa:ital,wght@0,400;0,600;0,700;1,400&family=Playfair+Display:wght@500;600;700;800&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
        <meta charSet="utf-8" />
        <link rel="icon" href="/logo_no_bg.svg" />
        <meta name="keywords" content="Anwesha, Anwesha 2027, IIT Patna, Cultural Fest, IITP Anwesha, Pronite, Fest Passes, Competitions, Workshops, College Festival, Bihar, East India Fest, Anwesha IITP" />
        <meta name="author" content="Anwesha IIT Patna" />

        {/* Structured Data (JSON-LD) for Search Engine Rich Results */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
