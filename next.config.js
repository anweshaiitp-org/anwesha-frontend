/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: false,
    optimizeFonts: false,
    eslint: {
        ignoreDuringBuilds: true,
    },
    images: {
        // true: images load directly from the site, without Vercel's image optimizer (free plan: 5,000 a month,
        // then they fail with error 402). Set to false to turn the optimizer back on.
        unoptimized: true,
        remotePatterns: [
            { protocol: 'https', hostname: 'images.unsplash.com' },
            { protocol: 'https', hostname: 'user-images.githubusercontent.com' },
            { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
            { protocol: 'https', hostname: 'www.internationalmusicfestival.com' },
            { protocol: 'https', hostname: 'drive.google.com' },
            { protocol: 'https', hostname: 'i.ibb.co' },
            { protocol: 'https', hostname: 'kvibbihar.com' },
            { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
            { protocol: 'https', hostname: 'res.cloudinary.com' },
        ],

    },

    async rewrites() {
        const backendUrl = (
            process.env.BACKEND_URL ||
            process.env.NEXT_PUBLIC_API_URL ||
            'https://oojebz6o4l.execute-api.localhost.localstack.cloud:4566/prod'
        ).trim().replace(/\/+$/, '')

        return [
            {
                source: '/api/backend/:path*',
                destination: `${backendUrl}/:path*`,
            },
        ]
    },
    async redirects() {
        return [
            {
                source: '/multicity',
                destination: '/coming-soon',
                permanent: false,
            },
            {
                source: '/all-multicity',
                destination: '/coming-soon',
                permanent: false,
            },
            // Old link to the CA hub; the program page lives at /campusambassador.
            { source: '/campus-ambassador', destination: '/campusambassador', permanent: false },
        ]
    },
}

module.exports = nextConfig
