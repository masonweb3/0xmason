import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleMarkdown } from '../src/components/article-markdown';
import { parseArticleContent } from '../src/lib/article-content';
import { canonicalExternalHref, externalLinkRel, internalArticleHref, isPlaceholderOrCredentialHref, parseXStatusUrl } from '../src/lib/article-links';

test('site article links use the canonical host, resolve moved categories and keep their destination', () => {
  const canonicalMap = { 'gate-card': '/resources/u-cards/gate-card', xesim: '/resources/esim/xesim' };
  for (const origin of ['https://0xmason.com', 'http://0xmason.com', 'https://www.0xmason.com']) {
    assert.equal(internalArticleHref(`${origin}/resources/esim/xesim?source=article#install`, canonicalMap), '/resources/esim/xesim?source=article#install');
    assert.equal(internalArticleHref(`${origin}/resources/global-accounts/gate-card?ref=1#fees`, canonicalMap), '/resources/u-cards/gate-card?ref=1#fees');
  }
  assert.equal(internalArticleHref('/resources/esim/xesim'), '/resources/esim/xesim');
});

test('external and unsafe URLs cannot become site links', () => {
  for (const href of [undefined, '', 'https://0xmason.com.example.org/', 'https://0xmason.com@other.example/', '//other.example/', 'javascript:alert(1)', 'mailto:hello@example.org']) {
    assert.equal(internalArticleHref(href), undefined, String(href));
  }
});

test('rendered article links distinguish editorial cross-links, referrals, chat invites and placeholders', () => {
  const html = renderToStaticMarkup(createElement(ArticleMarkdown, {
    content: '[教程](https://0xmason.com/resources/esim/xesim) [推荐](https://shop.example/ref) [群组](https://t.me/example_group) [来源](https://source.example/) http://用户名:密码@地址:端口',
    images: {},
    affiliateUrls: ['https://shop.example/ref'],
  }));
  assert.match(html, /<a href="\/resources\/esim\/xesim">教程<\/a>/);
  assert.match(html, /href="https:\/\/shop\.example\/ref" target="_blank" rel="sponsored nofollow noopener noreferrer"/);
  assert.match(html, /href="https:\/\/t\.me\/example_group" target="_blank" rel="nofollow noopener noreferrer"/);
  assert.match(html, /href="https:\/\/source\.example\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /<code>http:\/\/用户名:密码@地址:端口<\/code>/);
  assert.doesNotMatch(html, /href="http:\/\/%E7%94%A8/);
});

test('placeholder/credential detection and external rel helpers protect editorial citations', () => {
  assert.equal(isPlaceholderOrCredentialHref('http://user:pass@proxy.example:8080'), true);
  assert.equal(isPlaceholderOrCredentialHref('http://%E7%94%A8%E6%88%B7%E5%90%8D:%E5%AF%86%E7%A0%81@%E5%9C%B0%E5%9D%80:%E7%AB%AF%E5%8F%A3'), true);
  assert.equal(isPlaceholderOrCredentialHref('https://www.ifastgb.com/'), false);
  assert.equal(externalLinkRel('https://www.ifastgb.com/', false), 'noopener noreferrer');
  assert.equal(externalLinkRel('https://checkip.0xmason.com/', false), 'noopener noreferrer');
  assert.equal(externalLinkRel('https://t.me/masonweb3_talk', false), 'nofollow noopener noreferrer');
  assert.equal(externalLinkRel('https://www.ifastgb.com/ref', true), 'sponsored nofollow noopener noreferrer');
});

test('CDN mp4 embeds render as videos; other sources stay images', () => {
  const html = renderToStaticMarkup(createElement(ArticleMarkdown, {
    content: '![并排版](https://cdn.0xmason.com/media/video/a.mp4)\n\n![已知录屏](https://cdn.0xmason.com/video/2026-10-02_surge_home_auto_suspend_v2.b220002d136afe97.mp4)\n\n![外站](https://other.example/a.mp4)',
    images: {},
  }));
  assert.match(html, /<video src="https:\/\/cdn\.0xmason\.com\/media\/video\/a\.mp4#t=0\.1" controls="" playsInline="" preload="none" aria-label="并排版"><\/video><figcaption data-nosnippet="true">并排版<\/figcaption>/);
  assert.match(html, /poster="https:\/\/cdn\.0xmason\.com\/site\/images\/videos\/surge-home-auto-suspend\.[a-f0-9]+-604w\.webp"/);
  assert.doesNotMatch(html, /other\.example[^"]*"[^>]*controls/);
});

test('legacy @mason0x_ X links canonicalize to @0xmason in href and autolink text', () => {
  assert.equal(canonicalExternalHref('https://x.com/mason0x_'), 'https://x.com/0xmason');
  assert.equal(canonicalExternalHref('https://x.com/mason0x_/status/2097707364333871440'), 'https://x.com/0xmason/status/2097707364333871440');
  assert.equal(canonicalExternalHref('https://twitter.com/MASON0X_/status/123?s=20'), 'https://x.com/0xmason/status/123?s=20');
  assert.equal(canonicalExternalHref('https://x.com/mason0x_other/status/123'), undefined);
  assert.equal(canonicalExternalHref('https://x.com/0xmason/status/123'), undefined);

  const html = renderToStaticMarkup(createElement(ArticleMarkdown, {
    content: '[旧帖](https://x.com/mason0x_/status/111) https://x.com/mason0x_/status/222',
    images: {},
  }));
  assert.match(html, /href="https:\/\/x\.com\/0xmason\/status\/111"[^>]*>旧帖<\/a>/);
  assert.match(html, /href="https:\/\/x\.com\/0xmason\/status\/222"[^>]*>https:\/\/x\.com\/0xmason\/status\/222<\/a>/);
  assert.doesNotMatch(html, /mason0x_/i);
});

test('parseXStatusUrl canonicalizes X status variants and rejects non-status or unsafe URLs', () => {
  assert.deepEqual(parseXStatusUrl('https://x.com/0xmason/status/2098364236695236614'), {
    handle: '0xmason',
    statusId: '2098364236695236614',
    href: 'https://x.com/0xmason/status/2098364236695236614',
    displayUrl: 'x.com/0xmason/status/2098364236695236614',
    isOwner: true,
  });
  assert.equal(parseXStatusUrl('https://x.com/0xmason/status/2110389180719341985?s=20&t=abc')?.href, 'https://x.com/0xmason/status/2110389180719341985');
  assert.equal(parseXStatusUrl('https://x.com/0xmason/status/2122917968447431096/')?.href, 'https://x.com/0xmason/status/2122917968447431096');
  assert.equal(parseXStatusUrl('https://twitter.com/MASON0X_/status/2097707364333871440?s=46')?.href, 'https://x.com/0xmason/status/2097707364333871440');
  assert.equal(parseXStatusUrl('https://mobile.x.com/0XMASON/status/123456/photo/1')?.href, 'https://x.com/0xmason/status/123456/photo/1');
  assert.equal(parseXStatusUrl('https://mobile.x.com/0XMASON/status/123456/photo/1')?.displayUrl, 'x.com/0xmason/status/123456');
  assert.deepEqual(parseXStatusUrl('https://x.com/binance/status/987654321'), {
    handle: 'binance',
    statusId: '987654321',
    href: 'https://x.com/binance/status/987654321',
    displayUrl: 'x.com/binance/status/987654321',
    isOwner: false,
  });
  for (const invalid of [
    undefined,
    '',
    'https://x.com/0xmason',
    'https://x.com/i/status/123',
    'https://x.com/0xmason/status/not-a-number',
    'https://user:pass@x.com/0xmason/status/123',
    'https://x.com.evil.example/0xmason/status/123',
  ]) {
    assert.equal(parseXStatusUrl(invalid), undefined, String(invalid));
  }
});

test('standalone X status links render as self-contained post cards while inline and labeled links stay inline', () => {
  const html = renderToStaticMarkup(createElement(ArticleMarkdown, {
    content: [
      'https://x.com/0xmason/status/2098364236695236614',
      '',
      'https://x.com/0xmason/status/2110389180719341985?s=20',
      '',
      'https://twitter.com/mason0x_/status/2097707364333871440/',
      '',
      'https://x.com/0xmason/status/111\nhttps://x.com/0xmason/status/222',
      '',
      '开户看这篇 https://x.com/0xmason/status/333 （老户照旧能用）。',
      '',
      '[Neverless 开户实测](https://x.com/0xmason/status/444)',
      '',
      'https://x.com/0xmason/status/555 https://x.com/0xmason/status/666',
      '',
      'https://x.com/0xmason',
    ].join('\n'),
    images: {},
  }));

  assert.match(html, /<a href="https:\/\/x\.com\/0xmason\/status\/2098364236695236614" target="_blank" rel="noopener noreferrer" class="x-post-card">/);
  assert.match(html, /<a href="https:\/\/x\.com\/0xmason\/status\/2110389180719341985" target="_blank" rel="noopener noreferrer" class="x-post-card">/);
  assert.match(html, /<a href="https:\/\/x\.com\/0xmason\/status\/2097707364333871440" target="_blank" rel="noopener noreferrer" class="x-post-card">/);
  assert.match(html, /<div class="x-post-stack"><a href="https:\/\/x\.com\/0xmason\/status\/111"[^>]*class="x-post-card">[\s\S]*<a href="https:\/\/x\.com\/0xmason\/status\/222"[^>]*class="x-post-card">/);
  assert.match(html, /@0xmason · X 原帖/);
  assert.doesNotMatch(html, /\?s=20/);
  assert.doesNotMatch(html, /<(?:script|iframe)\b/i);

  assert.match(html, /<p>开户看这篇 <a href="https:\/\/x\.com\/0xmason\/status\/333" target="_blank" rel="noopener noreferrer">https:\/\/x\.com\/0xmason\/status\/333<\/a> （老户照旧能用）。<\/p>/);
  assert.match(html, /<p><a href="https:\/\/x\.com\/0xmason\/status\/444" target="_blank" rel="noopener noreferrer">Neverless 开户实测<\/a><\/p>/);
  assert.match(html, /<p><a href="https:\/\/x\.com\/0xmason\/status\/555" target="_blank" rel="noopener noreferrer">https:\/\/x\.com\/0xmason\/status\/555<\/a> <a href="https:\/\/x\.com\/0xmason\/status\/666" target="_blank" rel="noopener noreferrer">https:\/\/x\.com\/0xmason\/status\/666<\/a><\/p>/);
  assert.match(html, /<p><a href="https:\/\/x\.com\/0xmason" target="_blank" rel="noopener noreferrer">https:\/\/x\.com\/0xmason<\/a><\/p>/);
});

test('GFM Markdown tables render inside a scrollable wrapper with alignment and inline formatting', () => {
  const source = [
    '# 样稿',
    '',
    '![封面](cover.png)',
    '',
    '| 路线 | 实测损耗 | 到手币种 |',
    '| :--- | :---: | ---: |',
    '| **StarryBlu：**全球转账 | **0.3%** | `USDC`（[教程](https://0xmason.com/resources/global-accounts/starryblu)） |',
    '| Neverless | 2.1% | `USDT`（[官网](https://arbitrum.io/)） |',
  ].join('\n');
  const parsed = parseArticleContent(source);
  const html = renderToStaticMarkup(createElement(ArticleMarkdown, {
    content: parsed.body,
    images: {},
  }));

  assert.match(html, /<div class="article-table-wrap"><table><thead><tr><th style="text-align:left">路线<\/th><th style="text-align:center">实测损耗<\/th><th style="text-align:right">到手币种<\/th><\/tr><\/thead><tbody>/);
  assert.match(html, /<td style="text-align:left"><strong>StarryBlu：<\/strong> 全球转账<\/td>/);
  assert.match(html, /<td style="text-align:center"><strong>0\.3%<\/strong><\/td>/);
  assert.match(html, /<td style="text-align:right"><code>USDC<\/code>（<a href="\/resources\/global-accounts\/starryblu">教程<\/a>）<\/td>/);
  assert.match(html, /<td style="text-align:right"><code>USDT<\/code>（<a href="https:\/\/arbitrum\.io\/" target="_blank" rel="noopener noreferrer">官网<\/a>）<\/td><\/tr><\/tbody><\/table><\/div>/);
});
