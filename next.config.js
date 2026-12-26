const { existsSync } = require('fs');
const { resolve } = require('path');

const rootEnvLoaderPath = resolve(__dirname, '../../scripts/load-root-env.cjs');

if (existsSync(rootEnvLoaderPath)) {
  require(rootEnvLoaderPath).loadRootEnv();
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    // Apple reads which links open the app; the file has no extension, so its type is named here.
    return [
      { source: '/.well-known/apple-app-site-association', headers: [{ key: 'Content-Type', value: 'application/json' }] },
      // The team's pages: out of search, never inside another site, never kept by a shared cache.
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
  async redirects() {
    return ['/', '/privacy', '/terms'].map((source) => ({
      source,
      has: [{ type: 'query', key: 'lang', value: 'en' }],
      destination: source === '/' ? '/en' : `/en${source}`,
      permanent: true,
    }));
  },
};

module.exports = nextConfig;
