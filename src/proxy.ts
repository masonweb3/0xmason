import { NextResponse, type NextRequest } from 'next/server';
import { getResources, resourceHref } from '@/lib/resources';

export const config = {
  matcher: '/resources/:category/:article',
};

export async function proxy(request: NextRequest) {
  const normalized = request.nextUrl.pathname.replace(/\/+$/, '');
  const segments = normalized.split('/');
  if (segments.length !== 4 || segments[1] !== 'resources') return NextResponse.next();
  const [, , category, slug] = segments;
  if (!category || !slug) return NextResponse.next();
  const resources = await getResources();
  const matched = resources.find((item) => item.slug === slug);
  if (matched && matched.category !== category) {
    const target = new URL(resourceHref(matched), request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }
  return NextResponse.next();
}
