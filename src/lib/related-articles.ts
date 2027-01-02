import type { ResourceSummary } from './resources';

// Stable topic and brand signals used to connect related tutorials without relying on recency (-updatedAt).
const ENTITY_PATTERNS: ReadonlyArray<{ key: string; weight: number; pattern: RegExp }> = [
  // Exact institutions / products (higher weight so cluster pages link tightly)
  { key: 'brand:ifast', weight: 4, pattern: /\bifast\b|奕丰/i },
  { key: 'brand:schwab', weight: 4, pattern: /\bschwab\b|嘉信/i },
  { key: 'brand:ibkr', weight: 4, pattern: /\bibkr\b|盈透/i },
  { key: 'brand:wise', weight: 4, pattern: /\bwise\b/i },
  { key: 'brand:neverless', weight: 4, pattern: /\bneverless\b/i },
  { key: 'brand:kraken', weight: 4, pattern: /\bkrak(?:en)?\b|海妖/i },
  { key: 'brand:mexc', weight: 4, pattern: /\bmexc\b|抹茶/i },
  { key: 'brand:gate', weight: 4, pattern: /\bgate(?:\.io)?\b/i },
  { key: 'brand:bybit', weight: 4, pattern: /\bbybit\b/i },
  { key: 'brand:starryblu', weight: 4, pattern: /\bstarryblu\b/i },
  { key: 'brand:maya', weight: 4, pattern: /\bmaya\b|paymaya/i },
  { key: 'brand:dtcpay', weight: 4, pattern: /\bdtcpay\b/i },
  { key: 'brand:hsbc', weight: 4, pattern: /\bhsbc\b|汇丰/i },
  { key: 'brand:hangseng', weight: 4, pattern: /\bhangseng\b|恒生/i },
  { key: 'brand:za', weight: 4, pattern: /\bza\s*bank\b|众安/i },
  { key: 'brand:antbank', weight: 4, pattern: /\bantbank\b|蚂蚁银行|澳门蚂蚁/i },
  { key: 'brand:lloyds', weight: 4, pattern: /\blloyds\b|小马/i },
  { key: 'brand:monzo', weight: 4, pattern: /\bmonzo\b/i },
  { key: 'brand:zilch', weight: 4, pattern: /\bzilch\b/i },
  { key: 'brand:bochk', weight: 4, pattern: /\bbochk\b|中银香港|中国银行（香港）/i },
  { key: 'brand:worldfirst', weight: 4, pattern: /\bworldfirst\b|万里汇/i },
  { key: 'brand:backpack', weight: 4, pattern: /\bbackpack\b/i },
  { key: 'brand:chief', weight: 4, pattern: /\bchief\b|致富证券|致富/i },
  { key: 'brand:lemfi', weight: 4, pattern: /\blemfi\b/i },
  { key: 'brand:transfergo', weight: 4, pattern: /\btransfergo\b/i },
  { key: 'brand:infini', weight: 4, pattern: /\binfini\b/i },
  { key: 'brand:cashi', weight: 4, pattern: /\bcashi\b/i },
  { key: 'brand:paypal', weight: 4, pattern: /\bpaypal\b/i },
  { key: 'brand:tng', weight: 4, pattern: /\btng\b|touch\s*'?n\s*go|马币/i },
  { key: 'brand:fsm', weight: 4, pattern: /\bfsm\b/i },
  { key: 'brand:fosun', weight: 4, pattern: /\bfosun\b|复星/i },
  { key: 'brand:bit', weight: 4, pattern: /\bbit\b\s*证券|\/bit\b/i },
  { key: 'brand:biyapay', weight: 4, pattern: /\bbiyapay\b/i },
  { key: 'brand:alipayhk', weight: 4, pattern: /\balipayhk\b/i },
  { key: 'brand:coinbase', weight: 4, pattern: /\bcoinbase\b/i },
  { key: 'brand:saily', weight: 4, pattern: /\bsaily\b/i },
  { key: 'brand:lebara', weight: 4, pattern: /\blebara\b/i },
  { key: 'brand:lyca', weight: 4, pattern: /\blyca\b/i },
  { key: 'brand:tello', weight: 4, pattern: /\btello\b/i },
  { key: 'brand:xesim', weight: 4, pattern: /\bxesim\b/i },
  { key: 'brand:dito', weight: 4, pattern: /\bdito\b/i },
  { key: 'brand:hk-telco', weight: 4, pattern: /\bcsl\b|3hk|clubsim/i },
  { key: 'brand:chatgpt', weight: 4, pattern: /\bchatgpt\b|openai/i },
  { key: 'brand:claude', weight: 4, pattern: /\bclaude\b|\bopus\b|anthropic/i },
  { key: 'brand:apple-id', weight: 4, pattern: /apple\s*id|土区/i },
  { key: 'brand:surge', weight: 4, pattern: /\bsurge\b|\bclash\b/i },
  { key: 'brand:webshare', weight: 4, pattern: /\bwebshare\b|住宅\s*ip|家宽/i },
  { key: 'brand:gcp', weight: 4, pattern: /\bgcp\b|\bvps\b/i },

  // Broader topic clusters
  { key: 'topic:hk-bank', weight: 2, pattern: /港卡|香港银行|赴港|香港开户/ },
  { key: 'topic:uk-bank', weight: 2, pattern: /英国银行|英国四大行|英镑|fps/i },
  { key: 'topic:broker', weight: 2, pattern: /美股|港股|券商|入金|纳指|qdii|打新/i },
  { key: 'topic:ucard', weight: 2, pattern: /u\s*卡|黑卡|黑金卡|万事达卡|虚拟卡/i },
  { key: 'topic:crypto-ramp', weight: 2, pattern: /买\s*u|出金|回支付宝|c2c|usdt|usdc/i },
  { key: 'topic:crs-tax', weight: 3, pattern: /\bcrs\b|税务|所得税|报送/i },
  { key: 'topic:address-proof', weight: 3, pattern: /地址证明|月结单|账单导出|存款证明/ },
  { key: 'topic:esim-uk', weight: 2, pattern: /英国手机号|英国号|\+44/ },
  { key: 'topic:esim-us', weight: 2, pattern: /美国手机号|美国号/ },
  { key: 'topic:esim-hk', weight: 2, pattern: /香港手机卡|香港\s*esim/i },
  { key: 'topic:esim-keepalive', weight: 2, pattern: /\besim\b|保号|漫游|接码|收码/i },
  { key: 'topic:ai-sub', weight: 2, pattern: /ai\s*订阅|订阅|plus|pro|拼车|账单/i },
  { key: 'topic:infra-starter', weight: 2, pattern: /海外基建|十件套|全家桶|新手|百问百答/ },
  { key: 'topic:proxy', weight: 2, pattern: /代理|网关|旁路由|节点|\basn\b/i },
];

type ArticleSignal = {
  tokens: Map<string, number>;
};

function extractSignals(article: Pick<ResourceSummary, 'slug' | 'title' | 'summary' | 'seoTitle'>): ArticleSignal {
  const text = `${article.slug.replace(/-/g, ' ')} ${article.title} ${article.seoTitle} ${article.summary}`;
  const tokens = new Map<string, number>();
  for (const { key, weight, pattern } of ENTITY_PATTERNS) {
    if (pattern.test(text)) tokens.set(key, weight);
  }
  return { tokens };
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Selects deterministic, topic-clustered related articles that:
 * 1. Do NOT depend on `-updatedAt` (so publishing a new post never thrashes existing pages' HTML).
 * 2. Prioritize shared brands/topics (including helpful cross-category matches).
 * 3. Reserve 2 deterministic ring-neighbor slots in slug-sorted order so every article on the site
 *    is guaranteed steady incoming links (zero 1-in-degree orphan islands).
 */
export function selectRelatedArticles(
  current: Pick<ResourceSummary, 'slug' | 'category' | 'title' | 'summary' | 'seoTitle'>,
  allArticles: ResourceSummary[],
  count = 6,
): ResourceSummary[] {
  const candidates = allArticles.filter((item) => item.slug !== current.slug);
  if (candidates.length <= count) {
    return [...candidates].sort((a, b) => a.slug.localeCompare(b.slug));
  }

  const currentSignals = extractSignals(current);
  const scored = candidates.map((candidate) => {
    const candidateSignals = extractSignals(candidate);
    let score = candidate.category === current.category ? 1 : 0;
    for (const [token, weight] of currentSignals.tokens) {
      if (candidateSignals.tokens.has(token)) score += weight;
    }
    return {
      candidate,
      score,
      tieBreaker: stableHash(`${current.slug}:${candidate.slug}`),
    };
  });

  scored.sort((a, b) => b.score - a.score || a.tieBreaker - b.tieBreaker);

  // Reserve 2 slots for a deterministic 2-regular circulant backbone over hash-permuted slugs
  // (offsets +1 and +2). This guarantees mathematically that every article (including tiny
  // categories) receives >= 2 steady related-article in-links with zero recency churn.
  const hashedAll = [...allArticles].sort((a, b) => stableHash(a.slug) - stableHash(b.slug) || a.slug.localeCompare(b.slug));
  const ringNeighbors: ResourceSummary[] = [];
  const hashIndex = hashedAll.findIndex((item) => item.slug === current.slug);
  if (hashIndex >= 0 && hashedAll.length > 1) {
    for (const offset of [1, 2]) {
      const candidate = hashedAll[(hashIndex + offset) % hashedAll.length];
      if (candidate && candidate.slug !== current.slug && !ringNeighbors.some((item) => item.slug === candidate.slug)) {
        ringNeighbors.push(candidate);
      }
    }
  }

  const semanticSlots = Math.max(0, count - ringNeighbors.length);
  const picked: ResourceSummary[] = [];
  const seen = new Set<string>();

  for (const { candidate } of scored) {
    if (picked.length >= semanticSlots) break;
    if (!seen.has(candidate.slug)) {
      picked.push(candidate);
      seen.add(candidate.slug);
    }
  }

  for (const neighbor of ringNeighbors) {
    if (picked.length >= count) break;
    if (!seen.has(neighbor.slug)) {
      picked.push(neighbor);
      seen.add(neighbor.slug);
    }
  }

  for (const { candidate } of scored) {
    if (picked.length >= count) break;
    if (!seen.has(candidate.slug)) {
      picked.push(candidate);
      seen.add(candidate.slug);
    }
  }

  return picked;
}
