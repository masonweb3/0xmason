import { refreshPublicContent, verifyExpiryToken } from '@/cms/content-cache';

export async function POST(request: Request) {
  if (!verifyExpiryToken(request.headers.get('x-cache-expiry-token'))) {
    return new Response(null, { status: 404 });
  }
  refreshPublicContent();
  return new Response(null, { status: 204 });
}
