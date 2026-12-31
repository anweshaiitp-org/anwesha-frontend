import Head from 'next/head'
import { OG_IMAGE, absoluteUrl } from '../lib/site'

/** What Google and link previews show for a page. `path` is its one official address, without query. */
export default function Seo({ title, description, path, image = OG_IMAGE, imageAlt, noindex = false, jsonLd }) {
    const url = path && absoluteUrl(path)
    const picture = absoluteUrl(image)
    return (
        <Head>
            <title>{title}</title>
            {description && <meta name="description" content={description} />}
            {noindex && <meta name="robots" content="noindex, follow" />}
            {url && <link rel="canonical" href={url} key="canonical" />}
            {url && <meta property="og:url" content={url} key="og:url" />}
            <meta property="og:title" content={title} key="og:title" />
            {description && <meta property="og:description" content={description} key="og:description" />}
            <meta property="og:image" content={picture} key="og:image" />
            <meta property="og:image:alt" content={imageAlt || title} key="og:image:alt" />
            <meta name="twitter:title" content={title} key="twitter:title" />
            {description && <meta name="twitter:description" content={description} key="twitter:description" />}
            <meta name="twitter:image" content={picture} key="twitter:image" />
            {jsonLd && (
                <script
                    type="application/ld+json"
                    key="jsonld"
                    // "<" is escaped so that text from the admin panel cannot end the script
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
                />
            )}
        </Head>
    )
}
