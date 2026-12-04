import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleMarkdown } from '../src/components/article-markdown';
import { canonicalExternalHref, externalLinkRel, internalArticleHref, isPlaceholderOrCredentialHref } from '../src/lib/article-links';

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
    content: '![并排版](https://cdn.0xmason.com/media/video/a.mp4)\n\n![外站](https://other.example/a.mp4)',
    images: {},
  }));
  assert.match(html, /<video src="https:\/\/cdn\.0xmason\.com\/media\/video\/a\.mp4#t=0\.1" controls="" playsInline="" preload="metadata" aria-label="并排版"><\/video><figcaption>并排版<\/figcaption>/);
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
