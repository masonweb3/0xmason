import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";
import assets from './content/cdn-assets.json';
import { isIndexingEnabled } from './src/lib/site';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.0xmason.com', pathname: '/**' }],
  },
  turbopack: { root: process.cwd() },
  async headers() {
    const revision = process.env.VERCEL_GIT_COMMIT_SHA;
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    const edgeCache = [
      { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
      { key: 'CDN-Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=604800' },
      { key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=604800' },
    ];
    return [
      ...(revision && /^[a-f0-9]{40}$/.test(revision) ? [{ source: '/:path*', headers: [{ key: 'X-Site-Revision', value: revision }] }] : []),
      ...(!isIndexingEnabled() ? [{ source: '/:path*', headers: noindex }] : [
        // Dynamic DB routes stay force-dynamic so builds never query Postgres before migrations finish and redirects/expiries stay exact; cache them at Vercel's edge with a 7-day SWR window so crawlers get fast hits and ETag/304 support.
        ...['/', '/resources', '/resources/:category', '/resources/:category/:article', '/sitemap.xml', '/feed.xml'].map((source) => ({ source, headers: edgeCache })),
        ...['/admin/:path*', '/api/:path*', '/preview/:path*', '/styleguide', '/catalog/:path*'].map((source) => ({ source, headers: noindex })),
        { source: '/:path*', has: [{ type: 'host' as const, value: '.*\\.vercel\\.app' }], headers: noindex },
      ]),
    ];
  },
  async rewrites() {
    // Route `/resources` to an on-demand ISR dynamic slot so `next build` never queries Postgres while `/resources` emits ETag and 304.
    return [{ source: '/resources', destination: '/catalog/index' }];
  },
  async redirects() {
    return [{
      source: '/catalog/:path*',
      destination: '/resources',
      permanent: true,
    }, {
      source: '/resources/ai-subscriptions',
      destination: '/resources/u-cards',
      permanent: true,
    }, {
      source: '/resources/ai-subscriptions/bybit-eu',
      destination: '/resources/u-cards/bybit-eu',
      permanent: true,
    }, {
      source: '/resources/ai-subscriptions/:path*',
      destination: '/resources/global-accounts/:path*',
      permanent: true,
    }, ...Object.entries(assets).map(([path, asset]) => ({
      source: `/${path}`,
      destination: `https://cdn.0xmason.com/${asset.key}`,
      permanent: true,
    }))];
  },
};

const config = withPayload(nextConfig);
const payloadHeaders = config.headers!;
// Payload adds Critical-CH for its admin theme on every path, which makes Chrome fetch a visitor's first page twice.
config.headers = async () => (await payloadHeaders()).map((rule) => rule.headers.some(({ key }) => key === 'Critical-CH') ? { ...rule, source: '/admin/:path*' } : rule);

export default config;
