import { randomBytes, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';

export const PUBLIC_CACHE_REVALIDATE_SECONDS = 604800;
export const publicContentCache = { tags: ['0xmason-public-content-v1'], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS };

const expiryToken = randomBytes(32).toString('hex');
const expiryTimers = new Map<number, ReturnType<typeof setTimeout>>();

export function refreshPublicContent() {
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
  const maxTimeoutMs = Math.min(publicContentCache.revalidate * 1000, 2_000_000_000);
  if (Number.isFinite(delay) && delay > 0 && delay <= maxTimeoutMs) {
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
