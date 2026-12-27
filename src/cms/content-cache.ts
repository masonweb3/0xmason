import { randomBytes, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';

export const publicContentCache = { tags: ['0xmason-public-content-v1'], revalidate: 3600 };

const expiryToken = randomBytes(32).toString('hex');
const expiryTimers = new Map<number, ReturnType<typeof setTimeout>>();
let slugCategoryMemo: { expiresAt: number; map: Record<string, string> } | undefined;

export function readSlugCategoryMemo(): Record<string, string> | undefined {
  if (slugCategoryMemo && Date.now() < slugCategoryMemo.expiresAt) return slugCategoryMemo.map;
  slugCategoryMemo = undefined;
  return undefined;
}

export function writeSlugCategoryMemo(map: Record<string, string>, ttlMs = 60_000) {
  slugCategoryMemo = { expiresAt: Date.now() + ttlMs, map };
}

export function refreshPublicContent() {
  slugCategoryMemo = undefined;
  // CLI migrations have no Next request; HTTP mutations flush tags after the transaction commits.
  if (process.env.NEXT_RUNTIME) revalidateTag(publicContentCache.tags[0], { expire: 0 });
}

export function verifyExpiryToken(candidate: string | null): boolean {
  if (!candidate || candidate.length !== expiryToken.length) return false;
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(expiryToken));
}

export function scheduleContentExpiry(id: number, expiresAt: string | null | undefined, origin?: string) {
  const existing = expiryTimers.get(id);
  if (existing) {
    clearTimeout(existing);
    expiryTimers.delete(id);
  }
  if (!process.env.NEXT_RUNTIME || !expiresAt || !origin) return;
  const delay = Date.parse(expiresAt) - Date.now();
  if (Number.isFinite(delay) && delay > 0 && delay <= publicContentCache.revalidate * 1000) {
    const timer = setTimeout(() => {
      expiryTimers.delete(id);
      void fetch(`${origin}/api/cache-expiry`, {
        method: 'POST',
        headers: { 'x-cache-expiry-token': expiryToken },
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }, delay + 5);
    timer.unref?.();
    expiryTimers.set(id, timer);
  }
}
