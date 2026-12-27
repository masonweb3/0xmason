import { unstable_cache } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { publicContentCache, readSlugCategoryMemo, writeSlugCategoryMemo } from '@/cms/content-cache';

export const config = {
  matcher: '/resources/:category/:article',
};

// Dynamic import keeps Payload, Sharp, S3, and Postgres out of the proxy cold-start path when the 1.8 KB slug map is warm.
const getCachedSlugCategoryMap = unstable_cache(
  async (): Promise<Record<string, string>> => {
    const { getSlugCategoryMap } = await import('@/lib/resources');
    return getSlugCategoryMap();
  },
  ['0xmason-slug-categories-v4'],
  publicContentCache,
);

async function resolveSlugCategories(): Promise<Record<string, string>> {
  const memo = readSlugCategoryMemo();
  if (memo) return memo;
  const map = await getCachedSlugCategoryMap();
  writeSlugCategoryMemo(map);
  return map;
}

export async function proxy(request: NextRequest) {
  const normalized = request.nextUrl.pathname.replace(/\/+$/, '');
  const segments = normalized.split('/');
  if (segments.length !== 4 || segments[1] !== 'resources') return NextResponse.next();
  const [, , category, slug] = segments;
  if (!category || !slug) return NextResponse.next();
  const slugCategories = await resolveSlugCategories();
  const canonicalCategory = slugCategories[slug];
  if (canonicalCategory && canonicalCategory !== category) {
    const target = new URL(`/resources/${canonicalCategory}/${slug}`, request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }
  return NextResponse.next();
}
