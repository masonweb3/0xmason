import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PUBLIC_CACHE_REVALIDATE_SECONDS } from '../src/cms/content-cache';
import { author, breadcrumbs, collectionPageSchema, indexNowKey, isIndexingEnabled, pageMetadata, pingGoogleWebSub, schemaGraph, site, submitToIndexNow, webSubHubUrl, websiteNode } from '../src/lib/site';
import { informationPages } from '../src/lib/information';
import { StructuredData } from '../src/components/structured-data';
import { CDNImage } from '../src/components/cdn-image';
import { informationMetadata } from '../src/components/information-view';

test('Vercel excludes preview branches containing slashes while keeping main enabled', () => {
  const rules = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).git.deploymentEnabled as Record<string, boolean>;
  for (const branch of ['main', 'feature', 'codex/seo-search-console', 'dependabot/npm_and_yarn/example']) {
    const matches = Object.entries(rules).filter(([pattern]) => matchesGlob(branch, pattern));
    const enabled = !matches.length || matches.some(([, enabled]) => enabled);
    assert.equal(enabled, branch === 'main', branch);
  }
});

test('indexing requires production and an explicit opt-in', () => {
  for (const VERCEL_ENV of [undefined, 'development', 'preview', 'production']) {
    for (const SITE_INDEXING_ENABLED of [undefined, 'false', 'true']) {
      assert.equal(isIndexingEnabled({ VERCEL_ENV, SITE_INDEXING_ENABLED }), VERCEL_ENV === 'production' && SITE_INDEXING_ENABLED === 'true');
    }
  }
});

test('social metadata preserves actual uploaded dimensions and never invents unknown dimensions', () => {
  const input = { title: 'Example article', description: 'Example description', path: '/resources/esim/example' };
  const src = 'https://cdn.0xmason.com/media/example.webp';
  assert.deepEqual(pageMetadata({ ...input, image: { src, width: 1600, height: 900 } }).openGraph?.images, [{ url: src, width: 1600, height: 900, alt: input.title }]);
  assert.deepEqual(pageMetadata({ ...input, image: src }).openGraph?.images, [{ url: src, alt: input.title }]);
  assert.deepEqual(pageMetadata(input).openGraph?.images, [{ url: site.image, width: 1200, height: 630, alt: input.title }]);
  assert.equal(pageMetadata(input).alternates?.canonical, `${site.url}${input.path}`);
});

test('article metadata uses real publication and update timestamps without fabricating missing dates', () => {
  const publishedAt = '2026-01-01T00:00:00.000Z';
  const updatedAt = '2026-01-02T03:04:05.000Z';
  const withoutPub = pageMetadata({ title: 'Example', description: 'Description', path: '/example', article: { updatedAt } });
  assert.equal((withoutPub.openGraph as { modifiedTime?: string }).modifiedTime, updatedAt);
  assert.equal((withoutPub.openGraph as { publishedTime?: string }).publishedTime, undefined);
  const withPub = pageMetadata({ title: 'Example', description: 'Description', path: '/example', article: { publishedAt, updatedAt } });
  assert.equal((withPub.openGraph as { publishedTime?: string }).publishedTime, publishedAt);
  assert.equal((withPub.openGraph as { modifiedTime?: string }).modifiedTime, updatedAt);
});

test('structured data cannot close its script element through article content', () => {
  const value = { '@type': 'BlogPosting', headline: '</script><script>alert(1)</script>' };
  const html = renderToStaticMarkup(createElement(StructuredData, { value }));
  assert.equal((html.match(/<script/g) || []).length, 1);
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  assert.deepEqual(JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>'))), value);
});

test('titles that already name the site skip the brand suffix', () => {
  const about = pageMetadata({ title: '关于 Mason', description: 'About', path: '/about' });
  assert.deepEqual(about.title, { absolute: '关于 Mason' });
  assert.equal(about.openGraph?.title, '关于 Mason');
  const article = pageMetadata({ title: 'Gate U卡实测', description: 'Article', path: '/resources/global-accounts/gate-card' });
  assert.equal(article.title, 'Gate U卡实测');
  assert.equal(article.openGraph?.title, 'Gate U卡实测 · Mason');
});

test('IndexNow submits absolute URLs only from indexed production', async () => {
  const calls: RequestInit[] = [];
  const { fetch: realFetch } = globalThis;
  const env = { VERCEL_ENV: process.env.VERCEL_ENV, SITE_INDEXING_ENABLED: process.env.SITE_INDEXING_ENABLED };
  globalThis.fetch = async (_url, init) => { calls.push(init!); return new Response(null, { status: 202 }); };
  try {
    process.env.VERCEL_ENV = 'preview';
    process.env.SITE_INDEXING_ENABLED = 'true';
    await submitToIndexNow(['/']);
    assert.equal(calls.length, 0);
    process.env.VERCEL_ENV = 'production';
    await submitToIndexNow(['/resources/esim/saily', '/']);
    assert.deepEqual(JSON.parse(String(calls[0].body)), { host: '0xmason.com', key: indexNowKey, urlList: [`${site.url}/resources/esim/saily`, `${site.url}/`] });
    assert.equal(readFileSync(new URL(`../public/${indexNowKey}.txt`, import.meta.url), 'utf8'), indexNowKey);
  } finally {
    globalThis.fetch = realFetch;
    for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

test('Payload client hints stay on the admin so public pages are not fetched twice', async () => {
  const { default: config } = await import('../next.config');
  const rules = await config.headers!();
  const hinted = rules.filter((rule) => rule.headers.some(({ key }) => key === 'Critical-CH'));
  assert.deepEqual(hinted.map((rule) => rule.source), ['/admin/:path*']);
});

test('author metadata aligns with /about and collection schema lists canonical item URLs', () => {
  const meta = pageMetadata({ title: 'Example', description: 'Desc', path: '/resources/esim/saily', article: { updatedAt: '2026-11-29T00:00:00.000Z' } });
  assert.deepEqual(meta.authors, [{ name: site.name, url: `${site.url}/about` }]);
  assert.deepEqual((meta.openGraph as { authors?: string[] }).authors, [`${site.url}/about`]);
  assert.equal(site.social, 'https://x.com/0xmason');
  assert.ok(author.sameAs.includes('https://x.com/0xmason'));
  assert.ok(Array.isArray(author.knowsAbout) && author.knowsAbout.includes('海外银行开户') && author.knowsAbout.includes('港美股券商'));
  for (const page of Object.values(informationPages)) {
    assert.ok(page.description.length >= 60 && page.description.length <= 120, `information description length: ${page.title} (${page.description.length})`);
  }
  assert.equal((meta.twitter as { site?: string; creator?: string }).site, '@0xmason');
  assert.equal((meta.twitter as { site?: string; creator?: string }).creator, '@0xmason');
  assert.match(informationPages.contact.body, /https:\/\/x\.com\/0xmason/);
  assert.doesNotMatch(informationPages.contact.body, /mason0x_/i);
  const schema = collectionPageSchema({
    name: 'eSIM 保号',
    description: '海外号码与保号记录',
    path: '/resources/esim',
    items: [{ name: 'Saily', path: '/resources/esim/saily' }],
  });
  assert.equal(schema['@type'], 'CollectionPage');
  assert.equal(schema.mainEntity.numberOfItems, 1);
  assert.equal(schema.mainEntity.itemListElement[0].url, `${site.url}/resources/esim/saily`);
  assert.equal(site.siteName, 'Mason 的实测笔记');
  assert.equal(meta.openGraph?.siteName, 'Mason 的实测笔记');
  assert.deepEqual(informationMetadata('about').title, { absolute: '关于 Mason：海外银行、港美股与 eSIM 实测作者' });
  assert.deepEqual(informationMetadata('contact').title, { absolute: '联系 Mason：开户教程勘误、合作与反馈' });
  assert.deepEqual(informationMetadata('privacy').title, { absolute: '隐私政策：访问日志、托管与数据说明 · Mason' });
  assert.deepEqual(informationMetadata('terms').title, { absolute: '使用说明、风险免责与推荐披露 · Mason' });

  const graph = schemaGraph(
    websiteNode,
    author,
    breadcrumbs([{ name: '首页', path: '/' }, { name: '精选资源', path: '/resources' }, { name: 'eSIM 保号', path: '/resources/esim' }]),
    schema,
  );
  assert.equal(graph['@context'], 'https://schema.org');
  assert.equal(graph['@graph'].some((node) => '@context' in node), false);
  const imgHtml = renderToStaticMarkup(createElement(CDNImage, {
    src: 'https://cdn.0xmason.com/media/example.webp',
    sources: [
      { src: 'https://cdn.0xmason.com/media/example-640w.webp', width: 640 },
      { src: 'https://cdn.0xmason.com/media/example.webp', width: 1280 },
    ],
    alt: '实测截图',
    width: 1280,
    height: 720,
    sizes: '(max-width: 767px) 90vw, 680px',
  }));
  assert.match(imgHtml, /<picture><img [^>]*srcSet="https:\/\/cdn\.0xmason\.com\/media\/example-640w\.webp 640w, https:\/\/cdn\.0xmason\.com\/media\/example\.webp 1280w"/i);
  assert.doesNotMatch(imgHtml, /<source /i);

  const singleImgHtml = renderToStaticMarkup(createElement(CDNImage, {
    src: 'https://cdn.0xmason.com/media/single.webp',
    sources: [],
    alt: '单图',
    width: 48,
    height: 48,
    sizes: '48px',
  }));
  assert.doesNotMatch(singleImgHtml, /sizes=/i);
});

test('edge cache headers apply to static-path DB routes only in indexed production', async () => {
  const env = { VERCEL_ENV: process.env.VERCEL_ENV, SITE_INDEXING_ENABLED: process.env.SITE_INDEXING_ENABLED };
  const { default: config } = await import('../next.config');
  try {
    process.env.VERCEL_ENV = 'preview';
    process.env.SITE_INDEXING_ENABLED = 'false';
    const previewRules = await config.headers!();
    assert.equal(previewRules.some((rule) => rule.headers.some(({ key }) => key === 'Vercel-CDN-Cache-Control')), false);

    process.env.VERCEL_ENV = 'production';
    process.env.SITE_INDEXING_ENABLED = 'true';
    const prodRules = await config.headers!();
    const cachedSources = prodRules
      .filter((rule) => rule.headers.some(({ key }) => key === 'Vercel-CDN-Cache-Control'))
      .map((rule) => rule.source);
    assert.deepEqual(cachedSources, ['/', '/resources', '/about', '/contact', '/privacy', '/terms', '/resources/:category', '/resources/:category/:article', '/sitemap.xml', '/feed.xml']);

    const prodRedirects = await config.redirects!();
    assert.ok(prodRedirects.some((rule) => rule.destination === 'https://0xmason.com/:path*' && rule.permanent));
    assert.ok(prodRedirects.some((rule) => rule.source === '/resources/global-accounts/schwab-open' && rule.destination === '/resources/brokers/schwab-open'));
    assert.ok(prodRedirects.some((rule) => rule.source === '/resources/ai-subscriptions/schwab-open' && rule.destination === '/resources/brokers/schwab-open'));

    const prodRewrites = await config.rewrites!();
    assert.deepEqual(prodRewrites, [
      { source: '/', destination: '/catalog/home' },
      { source: '/resources', destination: '/catalog/index' },
    ]);

    process.env.VERCEL_ENV = 'preview';
    process.env.SITE_INDEXING_ENABLED = 'true';
    const previewRedirects = await config.redirects!();
    assert.equal(previewRedirects.some((rule) => rule.destination === 'https://0xmason.com/:path*'), false);
    assert.equal(PUBLIC_CACHE_REVALIDATE_SECONDS, 604800);
    const edgeRule = prodRules.find((rule) => rule.source === '/resources/:category');
    assert.ok(edgeRule?.headers.some(({ key, value }) => key === 'Vercel-CDN-Cache-Control' && value.includes('s-maxage=604800') && value.includes('stale-while-revalidate=2592000')));
    assert.ok(edgeRule?.headers.some(({ key, value }) => key === 'Cache-Control' && value === 'public, max-age=0, must-revalidate'));
  } finally {
    for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

test('public routes avoid Node.js proxy middleware and root catch-all 404 traps', () => {
  assert.equal(existsSync(new URL('../src/proxy.ts', import.meta.url)), false, 'src/proxy.ts must not intercept cached article traffic');
  assert.equal(existsSync(new URL('../src/middleware.ts', import.meta.url)), false, 'src/middleware.ts must not intercept cached public traffic');
  assert.equal(existsSync(new URL('../src/app/(frontend)/[[...home]]/page.tsx', import.meta.url)), false, 'root catch-all must not swallow random 404s into serverless');
});

test('public frontend routes route internal links through SiteLink to suppress automatic viewport RSC prefetch storms', () => {
  const siteLinkSource = readFileSync(new URL('../src/components/site-link.tsx', import.meta.url), 'utf8');
  assert.match(siteLinkSource, /prefetch\s*=\s*false/);
    const frontendFiles = [
    '../src/components/site-header.tsx',
    '../src/components/site-footer.tsx',
    '../src/components/cards.tsx',
    '../src/components/article-view.tsx',
    '../src/components/home-view.tsx',
    '../src/components/resources-view.tsx',
    '../src/components/category-view.tsx',
    '../src/components/information-view.tsx',
    '../src/app/(frontend)/catalog/[slot]/page.tsx',
    '../src/app/(frontend)/resources/[category]/page.tsx',
    '../src/app/(frontend)/resources/[category]/[article]/page.tsx',
    '../src/app/(frontend)/not-found.tsx',
  ];
  for (const relativePath of frontendFiles) {
    const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /from\s+['"]next\/link['"]/, `${relativePath} should use SiteLink`);
  }
});

test('WebSub hub ping fires only from indexed production', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const { fetch: realFetch } = globalThis;
  const env = { VERCEL_ENV: process.env.VERCEL_ENV, SITE_INDEXING_ENABLED: process.env.SITE_INDEXING_ENABLED };
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init: init! }); return new Response(null, { status: 204 }); };
  try {
    process.env.VERCEL_ENV = 'preview';
    process.env.SITE_INDEXING_ENABLED = 'true';
    await pingGoogleWebSub();
    assert.equal(calls.length, 0);
    process.env.VERCEL_ENV = 'production';
    await pingGoogleWebSub();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, webSubHubUrl);
    assert.equal(calls[0].init.body, 'hub.mode=publish&hub.url=https%3A%2F%2F0xmason.com%2Ffeed.xml');
  } finally {
    globalThis.fetch = realFetch;
    for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
