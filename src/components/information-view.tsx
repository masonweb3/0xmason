import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleMarkdown } from '@/components/article-markdown';
import { Link } from '@/components/site-link';
import { StructuredData } from '@/components/structured-data';
import { INFORMATION_UPDATED_AT, informationPage } from '@/lib/information';
import { absoluteUrl, author, breadcrumbs, pageMetadata, site } from '@/lib/site';

export function informationMetadata(info: string): Metadata {
  const page = informationPage(info);
  if (!page) notFound();
  const title = 'seoTitle' in page && page.seoTitle ? page.seoTitle : page.title;
  return pageMetadata({ title, description: page.description, path: `/${info}` });
}

export function InformationView({ info }: { info: string }) {
  const page = informationPage(info);
  if (!page) notFound();
  const pageUrl = absoluteUrl(`/${info}`);
  const modifiedIso = `${INFORMATION_UPDATED_AT}T00:00:00.000Z`;
  return <main id="main-content" className="article-page information-page">
    <StructuredData value={breadcrumbs([{ name: '首页', path: '/' }, { name: page.title, path: `/${info}` }])} />
    {info === 'about' && <StructuredData value={{ '@context': 'https://schema.org', '@type': 'ProfilePage', '@id': `${pageUrl}#profile`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'zh-CN', dateModified: modifiedIso, isPartOf: { '@id': `${site.url}/#website` }, mainEntity: author }} />}
    {info === 'contact' && <StructuredData value={{ '@context': 'https://schema.org', '@type': 'ContactPage', '@id': `${pageUrl}#contact`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'zh-CN', dateModified: modifiedIso, isPartOf: { '@id': `${site.url}/#website` }, about: { '@id': `${site.url}/#person` } }} />}
    <Link href="/" className="back-link">← 返回首页</Link>
    <header className="article-header">
      <h1>{page.title}</h1>
      <p className="article-summary">{page.description}</p>
      <p className="article-meta">更新于 <time dateTime={INFORMATION_UPDATED_AT}>{INFORMATION_UPDATED_AT}</time></p>
    </header>
    <div className="article-prose"><ArticleMarkdown content={page.body} images={{}} /></div>
  </main>;
}
