/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dev server: allow the preview gateway host + local hosts (Next 16 blocks unknown hosts by default)
  allowedDevOrigins: ['localhost', '127.0.0.1', '*.space-z.ai', '*.space-z.com'],
  // Proxy API calls to the Express backend running on port 4000 (same origin for the browser)
  async rewrites() {
    return [
      { source: '/api/:path*', destination: 'http://127.0.0.1:4000/api/:path*' },
    ];
  },
};

module.exports = nextConfig;
