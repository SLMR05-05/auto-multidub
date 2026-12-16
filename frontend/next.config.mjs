/** @type {import('next').NextConfig} */
const backendOrigin = process.env.BACKEND_ORIGIN?.replace(/\/+$/, '') || '';

// Split-domain deploy (frontend on Vercel, backend on Render): proxy /api/*
// to the backend so requests and the refresh_token cookie stay same-origin.
// The middleware gate reads the cookie on the frontend domain, which a
// cookie set by the Render domain would never reach.
if (backendOrigin) {
  process.env.NEXT_PUBLIC_API_ORIGIN = '';
}

const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1'],
  async rewrites() {
    return backendOrigin
      ? [{ source: '/api/:path*', destination: `${backendOrigin}/api/:path*` }]
      : [];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
