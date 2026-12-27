import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleMarkdown } from '@/components/article-markdown';
import { Link } from '@/components/site-link';
import { StructuredData } from '@/components/structured-data';
import { INFORMATION_UPDATED_AT, informationPage } from '@/lib/information';
import { absoluteUrl, author, breadcrumbs, pageMetadata, schemaGraph, site, websiteNode } from '@/lib/site';

export function informationMetadata(info: string): Metadata {
  const page = informationPage(info);
  if (!page) notFound();
  return pageMetadata({ title: page.seoTitle, description: page.description, path: `/${info}` });
}

export function InformationView({ info }: { info: string }) {
  const page = informationPage(info);
  if (!page) notFound();
  const pageUrl = absoluteUrl(`/${info}`);
  const modifiedIso = `${INFORMATION_UPDATED_AT}T00:00:00.000Z`;
  const crumbNode = breadcrumbs([{ name: '首页', path: '/' }, { name: page.title, path: `/${info}` }]);
  const pageNode = info === 'about'
    ? { '@type': 'ProfilePage', '@id': `${pageUrl}#profile`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'zh-CN', dateModified: modifiedIso, isPartOf: { '@id': `${site.url}/#website` }, breadcrumb: { '@id': `${pageUrl}#breadcrumb` }, mainEntity: author }
    : info === 'contact'
      ? { '@type': 'ContactPage', '@id': `${pageUrl}#contact`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'zh-CN', dateModified: modifiedIso, isPartOf: { '@id': `${site.url}/#website` }, breadcrumb: { '@id': `${pageUrl}#breadcrumb` }, about: { '@id': `${site.url}/#person` } }
      : { '@type': 'WebPage', '@id': `${pageUrl}#webpage`, url: pageUrl, name: page.title, description: page.description, inLanguage: 'zh-CN', dateModified: modifiedIso, isPartOf: { '@id': `${site.url}/#website` }, breadcrumb: { '@id': `${pageUrl}#breadcrumb` }, publisher: { '@id': `${site.url}/#person` } };
  const graphNodes = info === 'about' ? [websiteNode, crumbNode, pageNode] : [websiteNode, author, crumbNode, pageNode];
  return <main id="main-content" className="article-page information-page">
    <StructuredData value={schemaGraph(...graphNodes)} />
    <Link href="/" className="back-link">← 返回首页</Link>
    <header className="article-header">
      <h1>{page.title}</h1>
      <p className="article-summary">{page.description}</p>
      <p className="article-meta">更新于 <time dateTime={INFORMATION_UPDATED_AT}>{INFORMATION_UPDATED_AT}</time></p>
    </header>
    <div className="article-prose"><ArticleMarkdown content={page.body} images={{}} /></div>
  </main>;
}
