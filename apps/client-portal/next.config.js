//@ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@real-estate-agency/shared'],
  experimental: {
    // Enable server actions if needed
  },
  poweredByHeader: false,
  // /_next/image makes smaller only the site's own photos: with no
  // remotePatterns it refuses to fetch an address of another site. Without a
  // query in the address: each new one would count against Vercel's limit.
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // No other site may show this one in a frame.
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // The map's tile server needs to see which site asks.
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
