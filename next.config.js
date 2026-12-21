/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: false,
    optimizeFonts: false,
    eslint: {
        ignoreDuringBuilds: true,
    },
    images: {
        remotePatterns: [
            { protocol: 'https', hostname: 'images.unsplash.com' },
            { protocol: 'https', hostname: 'user-images.githubusercontent.com' },
            { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
            { protocol: 'https', hostname: 'www.internationalmusicfestival.com' },
            { protocol: 'https', hostname: 'drive.google.com' },
            { protocol: 'https', hostname: 'i.ibb.co' },
            { protocol: 'https', hostname: 'kvibbihar.com' },
            { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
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
            // The 2024 CA pages call endpoints that no longer exist; send them to the current program page.
            { source: '/ca-register', destination: '/campus-ambassador', permanent: false },
            { source: '/ca-login', destination: '/campus-ambassador', permanent: false },
            { source: '/leaderboard', destination: '/campus-ambassador', permanent: false },
        ]
    },
}

module.exports = nextConfig
