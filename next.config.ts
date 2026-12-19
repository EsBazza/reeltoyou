import type { NextConfig } from "next";

const noindex = [{ key: 'X-Robots-Tag', value: 'noindex' }];
const imageFonts = ['./assets/fonts/*'];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/t/p/**',
      },
    ],
  },
  outputFileTracingIncludes: { '/api/og': imageFonts, '/api/story': imageFonts },
  // Letters name real people: they can be found in the app, but not through search engines
  async headers() {
    return [
      { source: '/entry/:path*', headers: noindex },
      { source: '/name/:name', headers: noindex },
      { source: '/api/:path*', headers: noindex },
    ];
  },
};

export default nextConfig;
