import type { Metadata } from "next";
import { assetUrl, assetMetadata } from './cdn';

export const primaryCategories = [
  { slug: "banks", title: "海外银行开户" },
  { slug: "u-cards", title: "U 卡与支付" },
  { slug: "brokers", title: "港美股券商" },
  { slug: "global-accounts", title: "全球账户与出入金" },
  { slug: "tax-docs", title: "税务与海外资料" },
  { slug: "esim", title: "eSIM 保号" },
  { slug: "ai-reviews", title: "AI 测评" },
  { slug: "network", title: "网络工具" },
] as const;

export const headerCategories = [
  { slug: "banks", title: "海外银行" },
  { slug: "u-cards", title: "U 卡" },
  { slug: "brokers", title: "港美股券商" },
  { slug: "global-accounts", title: "全球账户" },
  { slug: "esim", title: "eSIM" },
] as const;

export const site = {
  name: "Mason",
  siteName: "Mason 的实测笔记",
  url: "https://0xmason.com",
  title: "U 卡、全球账户、eSIM 开卡实测 · Mason",
  description: "Mason 亲自开卡、付过账单的实测记录：U 卡、香港和澳门银行开户、全球账户、海外 eSIM 保号，以及 ChatGPT、Claude 订阅的付款方式。",
  social: "https://x.com/0xmason",
  image: assetUrl('images/social/mason.png'),
};

// One author entity for every page; its url is the about page, as Google recommends for article authors.
export const author = {
  "@type": "Person",
  "@id": `${site.url}/#person`,
  name: site.name,
  alternateName: "0xmason",
  url: `${site.url}/about`,
  image: assetUrl('images/avatar.png'),
  jobTitle: "AI 产品独立开发者",
  description: "前产品经理，现全职开发 AI 产品；长期实测并记录香港与海外银行开户、港美股券商出入金、全球多币种账户、U 卡跨境支付及海外 eSIM 保号。",
  knowsAbout: ["海外银行开户", "港美股券商", "跨境汇款与全球账户", "U 卡与跨境支付", "CRS 税务合规", "海外 eSIM 保号", "AI 产品开发"],
  sameAs: [site.social, "https://github.com/masonweb3"],
};

// Shared WebSite node inlined into every page's @graph so `isPartOf: { "@id": ".../#website" }` never dangles.
export const websiteNode = {
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  url: `${site.url}/`,
  name: site.siteName,
  alternateName: ["Mason", "0xmason", "0xmason.com"],
  description: site.description,
  inLanguage: "zh-CN",
  publisher: { "@id": `${site.url}/#person` },
};

export function schemaGraph(...nodes: Record<string, unknown>[]) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes.map((node) => {
      const copy = { ...node };
      delete copy["@context"];
      return copy;
    }),
  };
}

// Launch requires both the production environment and an explicit indexing opt-in.
export function isIndexingEnabled(environment: Record<string, string | undefined> = process.env) {
  return environment.VERCEL_ENV === "production" && environment.SITE_INDEXING_ENABLED === "true";
}

export function absoluteUrl(path: string) {
  return new URL(path, site.url).toString();
}

// Public by design: IndexNow verifies ownership through public/<key>.txt.
export const indexNowKey = "0xmason-indexnow";
export const webSubHubUrl = "https://pubsubhubbub.appspot.com/";

// Bing, and the search products built on its index, learn about a published page now instead of on the next sitemap crawl.
export async function submitToIndexNow(paths: string[]) {
  if (!isIndexingEnabled()) return;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(site.url).host, key: indexNowKey, urlList: paths.map(absoluteUrl) }),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.error(`IndexNow returned ${response.status}`);
  } catch (error) {
    console.error("IndexNow submission failed", error);
  }
}

// Google's official WebSub (PubSubHubbub) hub pushes RSS feed updates to Googlebot in real time.
export async function pingGoogleWebSub(feedPath = "/feed.xml") {
  if (!isIndexingEnabled()) return;
  try {
    const body = new URLSearchParams({ "hub.mode": "publish", "hub.url": absoluteUrl(feedPath) });
    const response = await fetch(webSubHubUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.error(`WebSub hub returned ${response.status}`);
  } catch (error) {
    console.error("WebSub hub notification failed", error);
  }
}

export function pageMetadata({ title, description, path, image = site.image, indexable = true, article }: {
  title: string;
  description: string;
  path: string;
  image?: string | { src: string; width?: number; height?: number };
  indexable?: boolean;
  article?: { publishedAt?: string; updatedAt: string };
}): Metadata {
  const index = isIndexingEnabled() && indexable;
  const branded = title.includes(site.name);
  const socialTitle = branded ? title : `${title} · ${site.name}`;
  const source = typeof image === 'string' ? { src: image, ...assetMetadata(image) } : image;
  const images = [{ url: absoluteUrl(source.src), ...(source.width && source.height ? { width: source.width, height: source.height } : {}), alt: title }];
  return {
    title: branded ? { absolute: title } : title,
    description,
    alternates: { canonical: absoluteUrl(path), types: { "application/rss+xml": absoluteUrl("/feed.xml") } },
    authors: [{ name: site.name, url: absoluteUrl("/about") }],
    robots: {
      index,
      follow: index,
      googleBot: { index, follow: index, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: {
      title: socialTitle,
      description,
      url: absoluteUrl(path),
      siteName: site.siteName,
      locale: "zh_CN",
      images,
      ...(article ? { type: "article" as const, authors: [absoluteUrl("/about")], ...(article.publishedAt ? { publishedTime: article.publishedAt } : {}), modifiedTime: article.updatedAt } : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, site: "@0xmason", creator: "@0xmason", images },
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  const currentPath = items[items.length - 1]?.path || "/";
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(currentPath)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem", position: index + 1, name: item.name, item: absoluteUrl(item.path),
    })),
  };
}

export function collectionPageSchema({ name, description, path, items }: {
  name: string;
  description: string;
  path: string;
  items: { name: string; path: string }[];
}) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    name,
    description,
    url,
    inLanguage: "zh-CN",
    isPartOf: { "@id": `${site.url}/#website` },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}
