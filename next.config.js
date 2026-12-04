/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    dirs: ['app', 'components', 'functions'],
  },
  images: {
    domains: ['cdn.discordapp.com', 'media.discordapp.net'],
  },
};

module.exports = nextConfig;
