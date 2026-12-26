import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleMarkdown } from '../src/components/article-markdown';
import { articleMediaReferences, createHeadingSlugger, extractBodyImageSources, extractBodyVideos, parseArticleContent, headingId } from '../src/lib/article-content';
import { cdnUrl, isWebPImage, mediaUrl, videoMetadata } from '../src/lib/cdn';
import { validateHTTPS, validateSlug } from '../src/cms/access';

test('heading slugger extracts plain text from formatted headings, deduplicates collisions, and matches rendered H2/H3 anchors', () => {
  const source = [
    '# 示例标题',
    '',
    '![封面](cover.png)',
    '',
    '## 1. 为什么选 **Wise** 与 `iFAST`？',
    '',
    '### 常见问题',
    '',
    '## 常见问题',
    '',
    '```bash',
    '## 代码块里的注释不应生成目录',
    '```',
  ].join('\n');
  const parsed = parseArticleContent(source);
  assert.deepEqual(parsed.headings, [
    { title: '1. 为什么选 Wise 与 iFAST？', id: '1-为什么选-wise-与-ifast', level: 2 },
    { title: '常见问题', id: '常见问题', level: 3 },
    { title: '常见问题', id: '常见问题-2', level: 2 },
  ]);
  const html = renderToStaticMarkup(createElement(ArticleMarkdown, { content: parsed.body, images: {} }));
  assert.match(html, /<h2 id="1-为什么选-wise-与-ifast">/);
  assert.match(html, /<h3 id="常见问题">常见问题<\/h3>/);
  assert.match(html, /<h2 id="常见问题-2">常见问题<\/h2>/);
  assert.doesNotMatch(html, /object-object/);

  const slugger = createHeadingSlugger(['main-content']);
  assert.equal(slugger('main-content'), 'main-content-2');
});

test('extractBodyImageSources skips stripped header cover and preserves inline + reference image order', () => {
  const md = '# 标题\n\n![封面](https://cdn.0xmason.com/media/cover.webp)\n\n正文 ![图一](https://cdn.0xmason.com/media/step1.webp) 与 ![图二][ref2] 以及 ![录屏](https://cdn.0xmason.com/video/2026-10-02_surge_home_auto_suspend_v2.b220002d136afe97.mp4)\n\n[ref2]: https://cdn.0xmason.com/media/step2.webp\n';
  assert.deepEqual(extractBodyImageSources(md), [
    'https://cdn.0xmason.com/media/step1.webp',
    'https://cdn.0xmason.com/media/step2.webp',
    'https://cdn.0xmason.com/video/2026-10-02_surge_home_auto_suspend_v2.b220002d136afe97.mp4',
  ]);
  assert.deepEqual(extractBodyVideos(md), [
    { src: 'https://cdn.0xmason.com/video/2026-10-02_surge_home_auto_suspend_v2.b220002d136afe97.mp4', title: '录屏' },
  ]);
  const vmeta = videoMetadata('https://cdn.0xmason.com/video/2026-10-02_surge_home_auto_suspend_v2.b220002d136afe97.mp4');
  assert.equal(vmeta.width, 604);
  assert.equal(vmeta.height, 410);
  assert.equal(vmeta.durationSeconds, 10);
  assert.equal(vmeta.durationIso, 'PT10S');
  assert.ok(vmeta.poster?.startsWith('https://cdn.0xmason.com/site/images/videos/surge-home-auto-suspend.') && vmeta.poster.endsWith('.webp'));
});

test('article media lookup selects mapped IDs and direct CDN filenames without loading the library', () => {
  assert.deepEqual(articleMediaReferences('![direct](https://cdn.0xmason.com/media/a%20b.webp)\n![reference][photo]\n\n[photo]: https://cdn.0xmason.com/media/c.webp\n\n![invalid](https://cdn.0xmason.com/media/%XX.webp)\n![parentheses](<https://cdn.0xmason.com/media/a(b).webp>)', { old: { mediaId: 12 }, duplicate: { mediaId: 12 }, legacy: {}, invalid: { mediaId: -1 } }), { ids: [12], filenames: ['a b.webp', 'c.webp', 'a(b).webp'] });
  assert.deepEqual(articleMediaReferences('![foreign](https://example.com/a.webp)', {}), { ids: [], filenames: [] });
});

test('source title and cover appear once, and heading hierarchy remains navigable', () => {
  const source = '# 示例标题\n\n![封面](cover.png)\n\n## 开始使用\n\n正文\n\n### 第二步\n';
  const result = parseArticleContent(source);
  assert.ok(!result.body.includes('# 示例标题'));
  assert.deepEqual(result.headings, [
    { title: '开始使用', id: '开始使用', level: 2 },
    { title: '第二步', id: '第二步', level: 3 },
  ]);
  assert.ok(result.body.includes('### 第二步'));
  assert.ok(source.startsWith('# 示例标题'));
  assert.equal(headingId('账户与支付 / AI'), '账户与支付-ai');
});

test('CDN addresses reject foreign origins, traversal and credentials', () => {
  assert.equal(isWebPImage('https://cdn.0xmason.com/media/example.webp'), true);
  for (const url of ['https://cdn.0xmason.com.evil.example/a.webp', 'https://user:password@cdn.0xmason.com/a.webp', 'http://cdn.0xmason.com/a.webp', 'https://cdn.0xmason.com/a.png']) assert.equal(isWebPImage(url), false);
  for (const key of ['../private', 'media/../private', '/absolute', 'media\\private']) assert.throws(() => cdnUrl(key));
  assert.throws(() => mediaUrl('../private.webp'));
  assert.throws(() => mediaUrl('valid.webp', 'private'));
});

test('editor links reject unsafe protocols and embedded credentials', () => {
  assert.equal(validateHTTPS('https://example.com/path'), true);
  for (const value of ['javascript:alert(1)', 'http://example.com', 'https://user:password@example.com']) assert.notEqual(validateHTTPS(value), true);
  assert.equal(validateSlug('example-2026'), true);
  for (const value of ['../admin', 'Two Words', 'foo/bar', '']) assert.notEqual(validateSlug(value), true);
});
