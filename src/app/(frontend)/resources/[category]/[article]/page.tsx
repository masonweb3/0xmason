import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCategories, getCategory, getResource, getResources, resourceHref } from '@/lib/resources';
import { selectRelatedArticles } from '@/lib/related-articles';
import { ArticleView } from '@/components/article-view';
import { pageMetadata } from '@/lib/site';

type PageParams = { category: string; article: string };

// Keep article rendering dynamic so category-move 308 redirects emit a single Location header
// (Next.js 16 ISR duplicates Location on permanentRedirect) and timed affiliate links expire on the clock;
// Vercel Edge caches public responses for 1h fresh + 7d SWR via Vercel-CDN-Cache-Control.
export const dynamic = 'force-dynamic';

async function findArticle(category: string, slug: string) {
  const article = await getResource(category, slug);
  if (article) return article;
  const moved = (await getResources()).find((item) => item.slug === slug);
  if (moved) permanentRedirect(resourceHref(moved));
  notFound();
}

export async function generateMetadata({ params }: { params: Promise<PageParams> }): Promise<Metadata> {
  const { category, article } = await params;
  const current = await findArticle(category, article);
  return pageMetadata({
    title: current.seoTitle,
    description: current.seoDescription,
    path: resourceHref(current),
    image: current.shareImage,
    article: { publishedAt: current.publishedAt, updatedAt: current.updatedAt },
  });
}

export default async function ArticlePage({ params }: { params: Promise<PageParams> }) {
  const { category: categorySlug, article: articleSlug } = await params;
  const article = await findArticle(categorySlug, articleSlug);
  const [category, categories, allResources] = await Promise.all([getCategory(article.category), getCategories(), getResources()]);
  if (!category) notFound();
  const related = selectRelatedArticles(article, allResources, 6);
  const categoryTitles = Object.fromEntries(categories.map((item) => [item.slug, item.title]));
  const canonicalPathsBySlug = Object.fromEntries(allResources.map((item) => [item.slug, resourceHref(item)]));
  return <ArticleView article={article} category={category} related={related} categoryTitles={categoryTitles} canonicalPathsBySlug={canonicalPathsBySlug} />;
}
