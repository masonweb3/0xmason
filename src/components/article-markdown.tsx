import { isValidElement, type ReactNode } from 'react';
import { ArrowUpRight, XLogo } from '@phosphor-icons/react/dist/ssr';
import { CDNImage as Image } from './cdn-image';
import Markdown, { type Components } from "react-markdown";
import remarkGfm from 'remark-gfm';
import { createHeadingSlugger } from "@/lib/article-content";
import { canonicalExternalHref, externalLinkRel, internalArticleHref, isPlaceholderOrCredentialHref, parseXStatusUrl, type XStatusLink } from '@/lib/article-links';
import { isCDNVideo, videoMetadata } from '@/lib/cdn';
import type { ArticleImage } from "@/lib/resources";

function reactNodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(reactNodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return reactNodeText(node.props.children);
  return '';
}

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { href?: unknown };
  children?: HastNode[];
};

function bareXStatusFromAnchor(child: HastNode, affiliateUrls: string[]): XStatusLink | undefined {
  if (child.type !== 'element' || child.tagName !== 'a') return undefined;
  const rawHref = typeof child.properties?.href === 'string' ? child.properties.href : undefined;
  if (!rawHref) return undefined;
  if (affiliateUrls.some((url) => rawHref === url || rawHref.startsWith(`${url}%EF%BC%88`))) return undefined;
  const textChildren = child.children ?? [];
  if (textChildren.length !== 1 || textChildren[0].type !== 'text') return undefined;
  const label = (textChildren[0].value ?? '').trim();
  if (label !== rawHref) return undefined;
  return parseXStatusUrl(rawHref);
}

function standaloneXStatusLinks(node: HastNode | undefined, affiliateUrls: string[]): XStatusLink[] | undefined {
  const children = node?.children;
  if (!children?.length) return undefined;
  const posts: XStatusLink[] = [];
  let sawBreakSinceLastPost = true;
  for (const child of children) {
    if (child.type === 'text') {
      const value = child.value ?? '';
      if (/^\s*$/.test(value)) {
        if (/\r?\n/.test(value)) sawBreakSinceLastPost = true;
        continue;
      }
      return undefined;
    }
    if (child.type === 'element' && child.tagName === 'br') {
      sawBreakSinceLastPost = true;
      continue;
    }
    const post = bareXStatusFromAnchor(child, affiliateUrls);
    if (!post) return undefined;
    if (posts.length > 0 && !sawBreakSinceLastPost) return undefined;
    posts.push(post);
    sawBreakSinceLastPost = false;
  }
  return posts.length ? posts : undefined;
}

function XPostCard({ post }: { post: XStatusLink }) {
  return (
    <a
      href={post.href}
      target="_blank"
      rel={externalLinkRel(post.href, false)}
      className="x-post-card"
    >
      <span className="x-post-icon" aria-hidden="true">
        <XLogo size={18} weight="bold" />
      </span>
      <span className="x-post-body">
        <span className="x-post-head">
          <strong>{post.isOwner ? 'Mason' : `@${post.handle}`}</strong>
          <span className="x-post-meta">{post.isOwner ? `@${post.handle} · X 原帖` : 'X 帖子'}</span>
        </span>
        <span className="x-post-url">{post.displayUrl}</span>
      </span>
      <span className="x-post-cta" aria-hidden="true">
        <span>查看原帖</span>
        <ArrowUpRight size={15} weight="bold" />
      </span>
    </a>
  );
}

export function ArticleMarkdown({ content, images, affiliateUrls = [], canonicalPathsBySlug }: { content: string; images: Record<string, ArticleImage>; affiliateUrls?: string[]; canonicalPathsBySlug?: Record<string, string> }) {
const slugger = createHeadingSlugger();
const components: Components = {
  h2({ children }) {
    return <h2 id={slugger(reactNodeText(children))}>{children}</h2>;
  },
  h3({ children }) {
    return <h3 id={slugger(reactNodeText(children))}>{children}</h3>;
  },
  p({ node, children }) {
    const xPosts = standaloneXStatusLinks(node as HastNode | undefined, affiliateUrls);
    if (xPosts?.length === 1) return <XPostCard post={xPosts[0]} />;
    if (xPosts && xPosts.length > 1) {
      return (
        <div className="x-post-stack">
          {xPosts.map((post, index) => <XPostCard post={post} key={`${post.href}-${index}`} />)}
        </div>
      );
    }
    const containsImage = node?.children.some((child) => child.type === "element" && child.tagName === "img");
    return containsImage ? <div className="article-image-paragraph">{children}</div> : <p>{children}</p>;
  },
  table({ children }) {
    return (
      <div className="article-table-wrap">
        <table>{children}</table>
      </div>
    );
  },
  img({ src, alt }) {
    // `![说明](https://cdn.0xmason.com/….mp4)` embeds a video with a static CDN WebP poster so preload="none" renders an instant preview frame.
    if (typeof src === "string" && isCDNVideo(src)) {
      const cleanSrc = src.split('#')[0];
      const dims = videoMetadata(cleanSrc);
      return (
        <figure className="article-figure">
          <video
            src={`${cleanSrc}#t=0.1`}
            poster={dims.poster}
            width={dims.width}
            height={dims.height}
            style={dims.width && dims.height ? { aspectRatio: `${dims.width} / ${dims.height}` } : undefined}
            controls
            playsInline
            preload="none"
            aria-label={alt}
          />
          <figcaption data-nosnippet>{alt}</figcaption>
        </figure>
      );
    }
    const image = typeof src === "string" ? images[src] : undefined;
    if (!image) return <span className="article-note">{alt || "图片"}（请先添加到媒体库）</span>;
    return (
      <figure className={`article-figure${image.height > image.width ? " article-figure-portrait" : ""}`}>
        <Image src={image.src} sources={image.sources} alt={alt ?? "文章截图"} width={image.width} height={image.height} sizes={image.height > image.width ? '(max-width: 767px) 90vw, 440px' : '(max-width: 767px) 90vw, 680px'} />
        <figcaption data-nosnippet>{alt}</figcaption>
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
