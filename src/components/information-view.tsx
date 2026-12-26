import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleMarkdown } from '@/components/article-markdown';
import { Link } from '@/components/site-link';
import { StructuredData } from '@/components/structured-data';
import { INFORMATION_UPDATED_AT, informationPage } from '@/lib/information';
import { author, breadcrumbs, pageMetadata } from '@/lib/site';

export function informationMetadata(info: string): Metadata {
  const page = informationPage(info);
  if (!page) notFound();
  return pageMetadata({ title: page.title, description: page.description, path: `/${info}` });
}

export function InformationView({ info }: { info: string }) {
  const page = informationPage(info);
  if (!page) notFound();
  return <main id="main-content" className="article-page information-page">
    <StructuredData value={breadcrumbs([{ name: '首页', path: '/' }, { name: page.title, path: `/${info}` }])} />
    {info === 'about' && <StructuredData value={{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: author }} />}
    <Link href="/" className="back-link">← 返回首页</Link>
    <header className="article-header">
      <h1>{page.title}</h1>
      <p className="article-summary">{page.description}</p>
      <p className="article-meta">更新于 <time dateTime={INFORMATION_UPDATED_AT}>{INFORMATION_UPDATED_AT}</time></p>
    </header>
    <div className="article-prose"><ArticleMarkdown content={page.body} images={{}} /></div>
  </main>;
}
