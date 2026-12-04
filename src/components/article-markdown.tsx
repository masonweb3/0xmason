import { CDNImage as Image } from './cdn-image';
import Markdown, { type Components } from "react-markdown";
import remarkGfm from 'remark-gfm';
import { headingId } from "@/lib/article-content";
import { canonicalExternalHref, externalLinkRel, internalArticleHref, isPlaceholderOrCredentialHref } from '@/lib/article-links';
import { isCDNVideo } from '@/lib/cdn';
import type { ArticleImage } from "@/lib/resources";

export function ArticleMarkdown({ content, images, affiliateUrls = [], canonicalPathsBySlug }: { content: string; images: Record<string, ArticleImage>; affiliateUrls?: string[]; canonicalPathsBySlug?: Record<string, string> }) {
const components: Components = {
  h2({ children }) {
    return <h2 id={headingId(String(children))}>{children}</h2>;
  },
  p({ node, children }) {
    const containsImage = node?.children.some((child) => child.type === "element" && child.tagName === "img");
    return containsImage ? <div className="article-image-paragraph">{children}</div> : <p>{children}</p>;
  },
  img({ src, alt }) {
    // `![说明](https://cdn.0xmason.com/….mp4)` embeds a video; #t=0.1 gives iOS a first frame.
    if (typeof src === "string" && isCDNVideo(src)) return (
      <figure className="article-figure">
        <video src={`${src}#t=0.1`} controls playsInline preload="metadata" aria-label={alt} />
        <figcaption>{alt}</figcaption>
      </figure>
    );
    const image = typeof src === "string" ? images[src] : undefined;
    if (!image) return <span className="article-note">{alt || "图片"}（请先添加到媒体库）</span>;
    return (
      <figure className={`article-figure${image.height > image.width ? " article-figure-portrait" : ""}`}>
        <Image src={image.src} sources={image.sources} alt={alt ?? "文章截图"} width={image.width} height={image.height} sizes={image.height > image.width ? '(max-width: 767px) 90vw, 440px' : '(max-width: 767px) 90vw, 680px'} />
        <figcaption>{alt}</figcaption>
      </figure>
    );
  },
  a({ href, children }) {
    // GFM includes a following Chinese parenthesis in a literal URL.
    const referral = affiliateUrls.find((url) => href === url || href?.startsWith(`${url}%EF%BC%88`));
    const annotation = referral && typeof children === 'string' && children.startsWith(`${referral}（`) ? children.slice(referral.length) : '';
    const internal = !referral && internalArticleHref(href, canonicalPathsBySlug);
    if (internal) return <a href={href?.startsWith('#') ? href : internal}>{children}</a>;
    if (!referral && isPlaceholderOrCredentialHref(href)) return <code>{children}</code>;
    const normalizedHref = referral ? undefined : canonicalExternalHref(href);
    const targetHref = referral || normalizedHref || href;
    const label = annotation ? referral : (normalizedHref && typeof children === 'string' && children === href ? normalizedHref : children);
    return <><a href={targetHref} target="_blank" rel={externalLinkRel(targetHref, Boolean(referral))}>{label}</a>{annotation}</>;
  },
  code({ children }) {
    if (children === "bybit.eu") return <a href="https://www.bybit.eu/" target="_blank" rel="sponsored nofollow noopener noreferrer">bybit.eu</a>;
    if (children === "chatgpt.com") return <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">chatgpt.com</a>;
    return <code>{children}</code>;
  },
};
  return <Markdown components={components} remarkPlugins={[remarkGfm]} skipHtml>{content}</Markdown>;
}
