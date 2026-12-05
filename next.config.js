/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Avatars and badges come from many hosts, so images are served as-is
    unoptimized: true,
  },
  async redirects() {
    return [{ source: '/discord', destination: 'https://discord.com/invite/S5VTuhTgtp', permanent: false }]
  },
  async headers() {
    return [
      {
        // Only the widget is meant to be embedded in other sites
        source: '/((?!widget/).*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },
}

module.exports = nextConfig

import('@opennextjs/cloudflare').then((m) => m.initOpenNextCloudflareForDev())
