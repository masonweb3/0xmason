import { createHash } from 'node:crypto';
import { publicContentCache } from '@/cms/content-cache';
import { getCategories, getResources, resourceHref } from '@/lib/resources';
import { absoluteUrl, isIndexingEnabled, site, webSubHubUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

const escapeXML = (value: string) => value.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

// Summaries only; pubDate uses the immutable first-publication timestamp while atom:updated and Last-Modified track edits.
export async function GET(request: Request) {
  const [categories, resources] = await Promise.all([getCategories(), getResources()]);
  const categoryTitle = new Map(categories.map((category) => [category.slug, category.title]));
  const latestUpdated = resources.reduce<string | undefined>((max, item) => (!max || item.updatedAt > max ? item.updatedAt : max), undefined);
  const lastModified = latestUpdated ? new Date(latestUpdated).toUTCString() : undefined;
  const items = resources.map((article) => {
    const url = absoluteUrl(resourceHref(article));
    const updatedIso = new Date(article.updatedAt).toISOString();
    const mediaAttrs = article.shareImage.width && article.shareImage.height
      ? ` width="${article.shareImage.width}" height="${article.shareImage.height}"`
      : '';
    const mediaNode = `<media:content url="${escapeXML(article.shareImage.src)}" medium="image" type="image/webp"${mediaAttrs}/>`;
    return `<item><title>${escapeXML(article.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${escapeXML(article.summary)}</description><category>${escapeXML(categoryTitle.get(article.category) || '')}</category><pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate><atom:updated>${escapeXML(updatedIso)}</atom:updated>${mediaNode}</item>`;
  }).join('');
  const lastBuildNode = lastModified ? `<lastBuildDate>${escapeXML(lastModified)}</lastBuildDate>` : '';
  const feed = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${escapeXML(site.title)}</title><link>${site.url}</link><description>${escapeXML(site.description)}</description><language>zh-CN</language>${lastBuildNode}<atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml"/><atom:link href="${escapeXML(webSubHubUrl)}" rel="hub"/>${items}</channel></rss>`;
  const etag = `"${createHash('sha256').update(feed).digest('hex').slice(0, 16)}"`;
  const cacheControl = isIndexingEnabled() ? 'public, max-age=0, s-maxage=604800, stale-while-revalidate=2592000' : 'no-store';
  const headers: Record<string, string> = {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': cacheControl,
    ...(isIndexingEnabled() ? { 'Vercel-Cache-Tag': publicContentCache.tags[0] } : {}),
    ETag: etag,
    ...(lastModified ? { 'Last-Modified': lastModified } : {}),
  };
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(feed, { headers });
}
