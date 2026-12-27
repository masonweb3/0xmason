import { CDNImage as Image } from './cdn-image';
import { Link } from './site-link';
import { ArrowUpRight, Info } from '@phosphor-icons/react/dist/ssr';
import { ArticleMarkdown } from './article-markdown';
import { ArticleContents } from './article-contents';
import { ArticleRichText, nodeText, richTextHeadings } from './article-richtext';
import { PostCard } from './cards';
import { CopyCode } from './copy-code';
import { StructuredData } from './structured-data';
import { parseArticleContent } from '@/lib/article-content';
import { resolveArticleVideos, resourceHref, type Category, type Resource, type ResourceSummary } from '@/lib/resources';
import { absoluteUrl, author, breadcrumbs, schemaGraph, site, websiteNode } from '@/lib/site';
import { assetUrl } from '@/lib/cdn';
import { offers } from '@/lib/offers';

export function ArticleView({ article, category, related = [], categoryTitles, canonicalPathsBySlug, preview = false }: { article: Resource; category: Category; related?: ResourceSummary[]; categoryTitles?: Record<string, string>; canonicalPathsBySlug?: Record<string, string>; preview?: boolean }) {
  const directoryHref = `/resources/${category.slug}`;
  const content = parseArticleContent(article.bodyFormat === 'markdown' ? article.markdown : nodeText(article.body?.root || {}));
  const headings = article.bodyFormat === 'markdown' ? content.headings : richTextHeadings(article.body);
  const offer = offers.find((item) => item.slug === article.slug);
  const publishedIso = article.publishedAt || article.updatedAt;
  const dateFormatter = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
  const published = dateFormatter.format(new Date(publishedIso));
  const updated = dateFormatter.format(new Date(article.updatedAt));
  const pageUrl = absoluteUrl(resourceHref(article));
  const coverCaption = article.cover?.alt && article.cover.alt !== '封面图' ? article.cover.alt : article.title;
  const rawImages = [article.shareImage, ...(article.cover && article.cover.src !== article.shareImage.src ? [article.cover] : [])];
  const schemaImages = rawImages.map((img) => ({
    '@type': 'ImageObject',
    url: img.src,
    ...(img.width && img.height ? { width: img.width, height: img.height } : {}),
    caption: coverCaption,
    creator: { '@id': `${site.url}/#person` },
    creditText: 'Mason (0xmason.com)',
    copyrightNotice: '© Mason (0xmason.com)',
    license: `${site.url}/terms`,
    acquireLicensePage: `${site.url}/terms`,
  }));
  const keywords = [...new Set([category.title, ...(article.brands || [])])];
  const resolvedVideos = article.videos ?? (article.bodyFormat === 'markdown' ? resolveArticleVideos(article.markdown) : []);
  const schemaVideos = resolvedVideos.map((video, index) => {
    const videoTitle = video.title || `${article.seoTitle} 实测录屏 ${index + 1}`;
    return {
      '@type': 'VideoObject',
      name: videoTitle,
      description: `${article.title}：${videoTitle}`,
      thumbnailUrl: [video.poster],
      contentUrl: video.src,
      uploadDate: publishedIso,
      duration: video.durationIso,
      width: video.width,
      height: video.height,
      inLanguage: 'zh-CN',
    };
  });
  return <main id="main-content" className="article-page">
    {preview ? <aside className="container preview-banner">文章预览 · 仅管理员可见 <Link href={`/admin/collections/articles/${article.id}`}>返回编辑</Link></aside> : (
      <StructuredData value={schemaGraph(
        websiteNode,
        {
          '@type': 'WebPage',
          '@id': pageUrl,
          url: pageUrl,
          name: article.title,
          description: article.seoDescription,
          inLanguage: 'zh-CN',
          isPartOf: { '@id': `${site.url}/#website` },
          breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
          mainEntity: { '@id': `${pageUrl}#article` },
          datePublished: publishedIso,
          dateModified: article.updatedAt,
        },
        breadcrumbs([{ name: '首页', path: '/' }, { name: '精选资源', path: '/resources' }, { name: category.title, path: directoryHref }, { name: article.title, path: resourceHref(article) }]),
        {
          '@type': 'BlogPosting',
          '@id': `${pageUrl}#article`,
          url: pageUrl,
          headline: article.title,
          description: article.seoDescription,
          inLanguage: 'zh-CN',
          isPartOf: { '@id': `${site.url}/#website` },
          mainEntityOfPage: { '@id': pageUrl },
          image: schemaImages,
          ...(schemaVideos.length ? { video: schemaVideos } : {}),
          datePublished: publishedIso,
          dateModified: article.updatedAt,
          wordCount: content.wordCount,
          timeRequired: `PT${content.readingMinutes}M`,
          author,
          publisher: { '@id': `${site.url}/#person` },
          isAccessibleForFree: true,
          articleSection: category.title,
          ...(keywords.length ? { keywords } : {}),
        },
      )} />
    )}
    <div className="container">
      <div className="article-columns">
        <header className="article-header">
          <nav className="breadcrumb" aria-label="面包屑"><Link href="/">首页</Link><span aria-hidden="true">/</span><Link href="/resources">精选资源</Link><span aria-hidden="true">/</span><Link href={directoryHref}>{category.title}</Link></nav>
          <h1>{article.title}</h1>
          <p className="article-summary">{article.summary}</p>
          <div className="article-meta">
            <Link className="article-author" href="/about" rel="author"><Image src={assetUrl('images/avatar.png')} width={32} height={32} alt="" sizes="32px" />Mason</Link>
            <time dateTime={publishedIso}>{published} 发布</time>
            <span>约 {content.readingMinutes} 分钟</span>
            <span>更新于 <time dateTime={article.updatedAt}>{updated}</time></span>
          </div>
          {article.hasAffiliate && <p className="article-aff" data-nosnippet><Info size={14} aria-hidden="true" />本文含推广链接和邀请码，通过它们开卡我可能获得奖励。</p>}
        </header>
      </div>
      {article.cover && <Image className="article-cover" src={article.cover.src} sources={article.cover.sources} width={article.cover.width} height={article.cover.height} alt={article.cover.alt === '封面图' ? article.title : article.cover.alt} preload sizes="(max-width: 767px) 90vw, 1200px" />}
      <div className="article-columns article-layout">
        {!!headings.length && <nav className="article-sidebar" aria-label="本篇文章目录" data-nosnippet><p>目录</p><ArticleContents headings={headings} /><a className="toc-back" href="#main-content">回到顶部</a></nav>}
        <div className="article-reading">
          {!!headings.length && <details className="article-toc" data-nosnippet><summary>文章目录<span>{headings.filter((h) => h.level !== 3).length || headings.length} 个章节</span></summary><nav aria-label="移动端文章章节目录"><ol>{headings.map((heading, index) => <li key={`${heading.id}-${index}`} className={heading.level === 3 ? 'toc-sub' : undefined}><a href={`#${heading.id}`}>{heading.title}</a></li>)}</ol></nav></details>}
          <article className="article-body article-prose">{article.bodyFormat === 'markdown' ? <ArticleMarkdown content={content.body} images={article.images} affiliateUrls={article.affiliateLinks.map((link) => link.url)} canonicalPathsBySlug={canonicalPathsBySlug} /> : article.body ? <ArticleRichText body={article.body} /> : null}</article>
        </div>
        {!!article.affiliateLinks.length && <aside className="article-offer" aria-label="推荐入口" data-nosnippet>
          {offer && (
            <div className="article-offer-figure">
              <div className="article-offer-head">
                <span>{offer.name}</span>
                <span className="verified-tag">{offer.verifiedAt} 核验</span>
              </div>
              <strong>{offer.figure}</strong>
              <span>{offer.figureNote}</span>
              {offer.promo && <span className="offer-promo">{offer.promo}</span>}
              {offer.statusNote && <span className="article-offer-status">{offer.statusNote}</span>}
            </div>
          )}
          {article.affiliateLinks.map((link) => (
            <div className="article-offer-link" key={link.id}>
              {!offer && <strong>{link.name}</strong>}
              {link.code && <CopyCode code={link.code} label={`${link.name} 邀请码`} className="code-button-block" />}
              {link.available
                ? <a href={link.url} className="primary-button primary-button-block" target="_blank" rel="sponsored nofollow noopener noreferrer">{link.label}<ArrowUpRight size={16} weight="bold" aria-hidden="true" /></a>
                : <p className="article-note">推荐入口已结束</p>}
            </div>
          ))}
          <p className="disclosure">推广 · 通过邀请码开卡我可能获得奖励</p>
        </aside>}
      </div>
      {!!related.length && <section className="related" aria-labelledby="related-heading">
        <h2 id="related-heading">相关文章</h2>
        <div className="post-grid">
          {related.map((post) => (
            <PostCard post={post} category={categoryTitles?.[post.category] || category.title} key={post.slug} />
          ))}
        </div>
      </section>}
    </div>
  </main>;
}
