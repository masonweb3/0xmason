import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getCategory, getResource, getResources, resourceHref } from '@/lib/resources';
import { selectRelatedArticles } from '@/lib/related-articles';
import { ArticleView } from '@/components/article-view';
import { pageMetadata } from '@/lib/site';

type PageParams = { category: string; article: string };

// On-demand ISR keeps next build free of database queries while emitting deterministic ETags,
// 304 Not Modified responses, query-param cache sharing, and <head> LCP image preloads across all articles.
// Historical moved-category URLs redirect at the CDN edge in next.config.ts; runtime CMS category edits redirect via src/proxy.ts.
export const revalidate = 3600;

export function generateStaticParams(): PageParams[] {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<PageParams> }): Promise<Metadata> {
  const { category, article } = await params;
  const current = await getResource(category, article);
  if (!current) notFound();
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
  const article = await getResource(categorySlug, articleSlug);
  if (!article) notFound();
  const [category, categories, allResources] = await Promise.all([getCategory(article.category), getCategories(), getResources()]);
  if (!category) notFound();
  const related = selectRelatedArticles(article, allResources, 6);
  const categoryTitles = Object.fromEntries(categories.map((item) => [item.slug, item.title]));
  const canonicalPathsBySlug = Object.fromEntries(allResources.map((item) => [item.slug, resourceHref(item)]));
  return <ArticleView article={article} category={category} related={related} categoryTitles={categoryTitles} canonicalPathsBySlug={canonicalPathsBySlug} />;
}
