import { site } from './site';

const NOFOLLOW_HOSTS = new Set(['t.me', 'telegram.me']);
const X_HOSTS = new Set(['x.com', 'twitter.com', 'mobile.x.com', 'mobile.twitter.com']);
const X_STATUS_PATH = /^\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d+)(\/(?:photo|video)\/\d+)?\/?$/i;

export type XStatusLink = {
  handle: string;
  statusId: string;
  href: string;
  displayUrl: string;
  isOwner: boolean;
};

// Parses standalone X/Twitter status URLs (including ?s=20, trailing slash, and legacy @mason0x_) into canonical card metadata.
export function parseXStatusUrl(href: string | undefined): XStatusLink | undefined {
  if (!href || !/^https?:\/\//i.test(href)) return undefined;
  try {
    const url = new URL(href);
    if (url.username || url.password) return undefined;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!X_HOSTS.has(host)) return undefined;
    const match = url.pathname.match(X_STATUS_PATH);
    if (!match) return undefined;
    const rawHandle = match[1];
    if (rawHandle.toLowerCase() === 'i') return undefined;
    const isOwner = /^0xmason$|^mason0x_$/i.test(rawHandle);
    const handle = isOwner ? '0xmason' : rawHandle;
    const statusId = match[2];
    const mediaSuffix = match[3] ? match[3].toLowerCase() : '';
    const canonicalBase = `x.com/${handle}/status/${statusId}`;
    return {
      handle,
      statusId,
      href: `https://${canonicalBase}${mediaSuffix}`,
      displayUrl: canonicalBase,
      isOwner,
    };
  } catch {
    return undefined;
  }
}

// Canonicalizes legacy @mason0x_ X URLs in older articles to @0xmason without churning CMS update timestamps.
export function canonicalExternalHref(href: string | undefined) {
  if (!href || !/^https?:\/\//i.test(href)) return undefined;
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!X_HOSTS.has(host)) return undefined;
    if (!/^\/mason0x_(?:\/|$)/i.test(url.pathname)) return undefined;
    const pathname = url.pathname.replace(/^\/mason0x_(?=\/|$)/i, '/0xmason');
    return `https://x.com${pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

export function internalArticleHref(href: string | undefined, canonicalPathsBySlug?: Record<string, string>) {
  if (!href) return undefined;
  try {
    const url = new URL(href, site.url);
    if (!['http:', 'https:'].includes(url.protocol) || !['0xmason.com', 'www.0xmason.com'].includes(url.host)) return undefined;
    let pathname = url.pathname;
    if (canonicalPathsBySlug) {
      const match = pathname.match(/^\/resources\/[^/]+\/([^/]+)$/);
      if (match && canonicalPathsBySlug[match[1]]) pathname = canonicalPathsBySlug[match[1]];
    }
    return `${pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

// Guards against GFM autolinking literal credential/placeholder examples such as `http://用户名:密码@地址:端口`.
export function isPlaceholderOrCredentialHref(href: string | undefined) {
  if (!href || !/^https?:\/\//i.test(href)) return false;
  try {
    const url = new URL(href);
    if (url.username || url.password) return true;
    if (!url.hostname.includes('.') || url.hostname.includes('%') || /[^\x20-\x7e]/.test(url.hostname)) return true;
    return false;
  } catch {
    return true;
  }
}

// Keep `sponsored nofollow` on paid referrals and `nofollow` on community chat invites; let editorial references pass normal citation trust.
export function externalLinkRel(href: string | undefined, referral: boolean) {
  if (referral) return 'sponsored nofollow noopener noreferrer';
  try {
    const host = new URL(href || '').hostname.toLowerCase().replace(/^www\./, '');
    if (NOFOLLOW_HOSTS.has(host)) return 'nofollow noopener noreferrer';
  } catch { /* Fall through to default safe rel. */ }
  return 'noopener noreferrer';
}
