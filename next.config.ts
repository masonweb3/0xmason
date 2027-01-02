import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";
import assets from './content/cdn-assets.json';
import { isIndexingEnabled } from './src/lib/site';

// Historical category-split destinations from the 2026-09 and 2026-11 migrations,
// served directly at the CDN router edge in 0ms without invoking a serverless proxy on canonical URLs.
const LEGACY_SPLIT_DESTINATIONS: Record<string, string> = {
  // Moved to `banks`
  'hong-kong-banking': 'banks',
  'first-hk-card': 'banks',
  hangseng: 'banks',
  'hk-card-risk-controls': 'banks',
  'hk-national-day-checklist': 'banks',
  'antbank-macao': 'banks',
  lloyds: 'banks',
  // Moved to `u-cards`
  'gate-card': 'u-cards',
  'mexc-card': 'u-cards',
  'mexc-black-gold-card': 'u-cards',
  'bybit-eu': 'u-cards',
  'u-card-compare': 'u-cards',
  'first-kit': 'u-cards',
  alipayhk: 'u-cards',
  'chatgpt-ph': 'u-cards',
  'turkey-apple-id': 'u-cards',
  'spotify-netflix-carpool': 'u-cards',
  'overseas-monthly-budget': 'u-cards',
  // Moved to `brokers`
  'first-broker': 'brokers',
  'schwab-open': 'brokers',
  'schwab-funding': 'brokers',
  'fosun-securities': 'brokers',
  bit: 'brokers',
  biyapay: 'brokers',
  'qdii-vs-us-stocks': 'brokers',
  // Moved to `tax-docs`
  'crs-faq': 'tax-docs',
  'crs-overseas-accounts-tax': 'tax-docs',
  'overseas-address-proof': 'tax-docs',
};

const LEGACY_AI_SUBSCRIPTIONS_TO_GLOBAL_ACCOUNTS = [
  'dtcpay',
  'fsm-hk',
  'ifast',
  'infra-faq',
  'infra-order',
  'krak-uk-ifast',
  'kraken-three-apps',
  'maya-cashi-usdt',
  'money-after-infra',
  'neverless-ifast',
  'starryblu',
  'u-offramp-hk',
  'u-onoff-kit',
  'u-onramp-routes',
  'u-to-alipay',
  'wise',
] as const;

const PUBLIC_EDGE_CACHE_ROUTES = [
  '/',
  '/resources',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/resources/:category',
  '/resources/:category/:article',
  '/sitemap.xml',
  '/feed.xml',
] as const;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.0xmason.com', pathname: '/**' }],
  },
  turbopack: { root: process.cwd() },
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react'],
  },
  async headers() {
    const revision = process.env.VERCEL_GIT_COMMIT_SHA;
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    const edgeCache = [
      { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
      { key: 'CDN-Cache-Control', value: 'public, s-maxage=604800, stale-while-revalidate=2592000' },
      { key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=604800, stale-while-revalidate=2592000' },
    ];
    return [
      ...(revision && /^[a-f0-9]{40}$/.test(revision) ? [{ source: '/:path*', headers: [{ key: 'X-Site-Revision', value: revision }] }] : []),
      ...(!isIndexingEnabled() ? [{ source: '/:path*', headers: noindex }] : [
        // Edge cache headers pair with on-demand ISR, static info pages, and XML route handlers with a 7-day SWR window so crawlers get fast hits and ETag/304 support.
        ...PUBLIC_EDGE_CACHE_ROUTES.map((source) => ({ source, headers: edgeCache })),
        ...['/admin/:path*', '/api/:path*', '/preview/:path*', '/styleguide', '/catalog/:path*'].map((source) => ({ source, headers: noindex })),
        { source: '/:path*', has: [{ type: 'host' as const, value: '.*\\.vercel\\.app' }], headers: noindex },
      ]),
    ];
  },
  async rewrites() {
    // Route `/` and `/resources` to on-demand ISR dynamic slots so `next build` never queries Postgres,
    // both hubs emit ETag/304, and unmatched random 404 paths stay on static edge `/_not-found` instead of a root catch-all.
    return [
      { source: '/', destination: '/catalog/home' },
      { source: '/resources', destination: '/catalog/index' },
    ];
  },
  async redirects() {
    const splitRedirects = Object.entries(LEGACY_SPLIT_DESTINATIONS).flatMap(([slug, targetCategory]) => [
      {
        source: `/resources/global-accounts/${slug}`,
        destination: `/resources/${targetCategory}/${slug}`,
        permanent: true,
      },
      {
        source: `/resources/ai-subscriptions/${slug}`,
        destination: `/resources/${targetCategory}/${slug}`,
        permanent: true,
      },
    ]);
    const legacyAiToGlobalRedirects = LEGACY_AI_SUBSCRIPTIONS_TO_GLOBAL_ACCOUNTS.map((slug) => ({
      source: `/resources/ai-subscriptions/${slug}`,
      destination: `/resources/global-accounts/${slug}`,
      permanent: true,
    }));

    return [
      // Consolidate production *.vercel.app alias traffic and backlinks onto the canonical domain while leaving preview builds accessible.
      ...(isIndexingEnabled() ? [{
        source: '/:path*',
        has: [{ type: 'host' as const, value: '.*\\.vercel\\.app' }],
        destination: 'https://0xmason.com/:path*',
        permanent: true,
      }] : []),
      {
        source: '/catalog/:path*',
        destination: '/resources',
        permanent: true,
      },
      {
        source: '/resources/ai-subscriptions',
        destination: '/resources/u-cards',
        permanent: true,
      },
      ...splitRedirects,
      ...legacyAiToGlobalRedirects,
      ...Object.entries(assets).map(([path, asset]) => ({
        source: `/${path}`,
        destination: `https://cdn.0xmason.com/${asset.key}`,
        permanent: true,
      })),
    ];
  },
};

const config = withPayload(nextConfig);
const payloadHeaders = config.headers!;
// Payload adds Critical-CH for its admin theme on every path, which makes Chrome fetch a visitor's first page twice.
config.headers = async () => (await payloadHeaders()).map((rule) => rule.headers.some(({ key }) => key === 'Critical-CH') ? { ...rule, source: '/admin/:path*' } : rule);

export default config;
