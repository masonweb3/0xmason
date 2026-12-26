import { createHash } from 'node:crypto';
import { publicContentCache } from '@/cms/content-cache';
import { getCategories, getResources, resourceHref, type ArticleVideo } from '@/lib/resources';
import { INFORMATION_UPDATED_AT, informationPages } from '@/lib/information';
import { absoluteUrl, isIndexingEnabled } from '@/lib/site';

export const dynamic = 'force-dynamic';

const escapeXML = (value: string) => value.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

type SitemapVideo = Pick<ArticleVideo, 'src' | 'title' | 'poster' | 'durationSeconds'> & {
  description: string;
  publishedAt: string;
};

type SitemapItem = {
  url: string;
  lastModified?: string;
  images?: string[];
  videos?: SitemapVideo[];
};

function renderSitemapXML(items: SitemapItem[]) {
  const entries = items.map(({ url, lastModified, images, videos }) => {
    const imageNodes = (images || []).map((src) => `<image:image><image:loc>${escapeXML(src)}</image:loc></image:image>`).join('');
    const videoNodes = (videos || []).map((video) => (
      `<video:video>` +
      `<video:thumbnail_loc>${escapeXML(video.poster)}</video:thumbnail_loc>` +
      `<video:title>${escapeXML(video.title)}</video:title>` +
      `<video:description>${escapeXML(video.description)}</video:description>` +
      `<video:content_loc>${escapeXML(video.src)}</video:content_loc>` +
      `<video:duration>${video.durationSeconds}</video:duration>` +
      `<video:publication_date>${escapeXML(video.publishedAt)}</video:publication_date>` +
      `</video:video>`
    )).join('');
    const lastmodNode = lastModified ? `<lastmod>${escapeXML(lastModified)}</lastmod>` : '';
    return `<url><loc>${escapeXML(url)}</loc>${imageNodes}${videoNodes}${lastmodNode}</url>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${entries}</urlset>`;
}

export async function GET(request: Request) {
  if (!isIndexingEnabled()) {
    return new Response(renderSitemapXML([]), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const [categories, resources] = await Promise.all([getCategories(), getResources()]);
  // Listing pages bump <lastmod> when a new article publishes; HTTP Last-Modified reflects the newest edit.
  const latestPublished = resources[0]?.publishedAt;
  const latestUpdated = resources.reduce<string | undefined>((max, item) => (!max || item.updatedAt > max ? item.updatedAt : max), undefined);
  const infoLastModified = `${INFORMATION_UPDATED_AT}T00:00:00.000Z`;

  const items: SitemapItem[] = [
    { url: absoluteUrl('/'), lastModified: latestPublished },
    { url: absoluteUrl('/resources'), lastModified: latestPublished },
    ...Object.keys(informationPages).map((slug) => ({ url: absoluteUrl(`/${slug}`), lastModified: infoLastModified })),
    ...categories.flatMap((category) => {
      const newest = resources.find((article) => article.category === category.slug);
      return newest ? [{ url: absoluteUrl(`/resources/${category.slug}`), lastModified: newest.publishedAt }] : [];
    }),
    ...resources.filter((article) => article.status === 'ready').map((article) => ({
      url: absoluteUrl(resourceHref(article)),
      lastModified: article.updatedAt,
      images: [...new Set([article.shareImage.src, ...(article.cover ? [article.cover.src] : []), ...(article.inlineImages || [])])],
      videos: (article.videos || []).map((video, index) => {
        const videoTitle = video.title || `${article.seoTitle} 实测录屏 ${index + 1}`;
        return {
          src: video.src,
          title: videoTitle,
          description: `${article.title}：${videoTitle}`,
          poster: video.poster,
          durationSeconds: video.durationSeconds,
          publishedAt: article.publishedAt,
        };
      }),
    })),
  ];

  const xml = renderSitemapXML(items);
  const etag = `"${createHash('sha256').update(xml).digest('hex').slice(0, 16)}"`;
  const lastModified = latestUpdated ? new Date(latestUpdated).toUTCString() : undefined;
  const headers: Record<string, string> = {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=604800',
    'Vercel-Cache-Tag': publicContentCache.tags[0],
    ETag: etag,
    ...(lastModified ? { 'Last-Modified': lastModified } : {}),
  };

  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(xml, { headers });
}
