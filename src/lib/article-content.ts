import { CDN_ORIGIN, MEDIA_PREFIX, isCDNVideo } from './cdn';
import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Root, RootContent } from 'mdast';

function mdastText(node: Root | RootContent): string {
  if ('value' in node && typeof node.value === 'string') return node.value;
  if ('alt' in node && typeof node.alt === 'string') return node.alt;
  if ('children' in node && Array.isArray(node.children)) return node.children.map(mdastText).join('');
  return '';
}

export function articleMediaReferences(markdown: string, images: Record<string, { mediaId?: number }>) {
  const ids = [...new Set(Object.values(images).flatMap((image) => typeof image?.mediaId === 'number' && Number.isSafeInteger(image.mediaId) && image.mediaId > 0 ? [image.mediaId] : []))];
  const filenames = new Set<string>();
  function visit(node: Root | RootContent) {
    if (node.type === 'image' || node.type === 'definition') {
      try {
        const parsed = new URL(node.url);
        if (parsed.origin === CDN_ORIGIN && parsed.pathname.startsWith(`/${MEDIA_PREFIX}/`)) filenames.add(decodeURIComponent(parsed.pathname.slice(`/${MEDIA_PREFIX}/`.length)));
      } catch { /* Malformed image URLs remain unresolved, as in the renderer. */ }
    }
    if ('children' in node) node.children.forEach(visit);
  }
  visit(fromMarkdown(markdown));
  return { ids, filenames: [...filenames] };
}

export function extractBodyImageSources(markdown: string): string[] {
  const { body } = parseArticleContent(markdown);
  const defs = new Map<string, string>();
  const urls: string[] = [];
  const tree = fromMarkdown(body);
  function collectDefs(node: Root | RootContent) {
    if (node.type === 'definition') defs.set(node.identifier.toLowerCase(), node.url);
    if ('children' in node) node.children.forEach(collectDefs);
  }
  function collectImgs(node: Root | RootContent) {
    if (node.type === 'image' && node.url) urls.push(node.url);
    else if (node.type === 'imageReference') {
      const resolved = defs.get(node.identifier.toLowerCase());
      if (resolved) urls.push(resolved);
    }
    if ('children' in node) node.children.forEach(collectImgs);
  }
  collectDefs(tree);
  collectImgs(tree);
  return urls;
}

export type ArticleHeading = { title: string; id: string; level: 2 | 3 };

export function extractBodyVideos(markdown: string): { src: string; title: string }[] {
  const { body } = parseArticleContent(markdown);
  const defs = new Map<string, string>();
  const videos: { src: string; title: string }[] = [];
  const seen = new Set<string>();
  const tree = fromMarkdown(body);
  function collectDefs(node: Root | RootContent) {
    if (node.type === 'definition') defs.set(node.identifier.toLowerCase(), node.url);
    if ('children' in node) node.children.forEach(collectDefs);
  }
  function collectVideos(node: Root | RootContent) {
    let url: string | undefined;
    let alt = '';
    if (node.type === 'image' && node.url) {
      url = node.url;
      alt = (node.alt || '').trim();
    } else if (node.type === 'imageReference') {
      url = defs.get(node.identifier.toLowerCase());
      alt = (node.alt || '').trim();
    }
    if (url && isCDNVideo(url)) {
      const cleanUrl = url.split('#')[0];
      if (!seen.has(cleanUrl)) {
        seen.add(cleanUrl);
        videos.push({ src: cleanUrl, title: alt });
      }
    }
    if ('children' in node) node.children.forEach(collectVideos);
  }
  collectDefs(tree);
  collectVideos(tree);
  return videos;
}

export function headingId(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

export function createHeadingSlugger(reserved: Iterable<string> = ['main-content', 'related-heading']) {
  const used = new Set<string>(reserved);
  return (text: string, fallback = 'section') => {
    const base = headingId(text) || fallback;
    if (!used.has(base)) {
      used.add(base);
      return base;
    }
    let suffix = 2;
    while (used.has(`${base}-${suffix}`)) suffix += 1;
    const unique = `${base}-${suffix}`;
    used.add(unique);
    return unique;
  };
}

export function parseArticleContent(original: string) {
  // The page header renders the source title and cover once; the source file stays intact.
  let body = original.replace(/^# .+\r?\n\s*!\[[^\]]*\]\([^)]+\)\s*/, "")
    // CommonMark needs a boundary after emphasis ending in punctuation before CJK text.
    .replace(/\*\*([^*\n]+[\p{P}\p{S}])\*\*(?=[\p{L}\p{N}])/gu, "**$1** ");
  // Older articles start at level three; preserve nested headings in newer articles.
  if (!/^## /m.test(body)) body = body.replace(/^### /gm, "## ");
  const slugger = createHeadingSlugger();
  const headings: ArticleHeading[] = [];
  const tree = fromMarkdown(body);
  for (const node of tree.children) {
    if (node.type === 'heading' && (node.depth === 2 || node.depth === 3)) {
      const title = mdastText(node).trim();
      const id = slugger(title);
      if (title) headings.push({ title, id, level: node.depth });
    }
  }
  const chineseCharacters = (body.match(/[\p{Script=Han}]/gu) ?? []).length;
  const words = (body.match(/[a-zA-Z0-9]+/g) ?? []).length;
  const wordCount = chineseCharacters + words;
  const readingMinutes = Math.max(1, Math.ceil(chineseCharacters / 400 + words / 200));
  return { body, headings, readingMinutes, wordCount };
}
