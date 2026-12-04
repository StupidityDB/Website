/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    dirs: ['app', 'components', 'functions'],
  },
  images: {
    domains: ['cdn.discordapp.com', 'media.discordapp.net'],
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
};

module.exports = nextConfig;
