import { site } from './site';

const NOFOLLOW_HOSTS = new Set(['t.me', 'telegram.me']);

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
