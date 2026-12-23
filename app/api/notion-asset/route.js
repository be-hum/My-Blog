import { NextResponse } from 'next/server';
import resolveAssetUrl from '../../../lib/notion-assets';

// Notion-hosted files live behind signed S3 URLs that expire after ~1 hour,
// so pages can't link to them directly. This route resolves a fresh signed URL
// and returns the file itself with 200, so this URL is the image's stable
// address for browsers and crawlers.
//
// It used to answer 307 → signed URL: crawlers (Naver Yeti, Googlebot-Image)
// then record a temporary redirect to a link that dies within the hour, and
// since the redirect was cached for only 50 minutes, a crawl of many images
// fanned out into Notion API calls, hit the rate limit and returned 502.
// Serving the bytes lets the CDN keep them for a day, so Notion is asked rarely.

const UUID_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

// Vercel caps buffered function responses at 4.5 MB but exempts streamed ones,
// and its CDN caches streamed responses up to 20 MB. Anything bigger keeps the
// old redirect so it still loads.
const MAX_PROXY_BYTES = 20 * 1024 * 1024;
const CDN_CACHE = 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=2592000';
const REDIRECT_CACHE = 'public, max-age=3000, s-maxage=3000';

function redirectTo(url) {
  return NextResponse.redirect(url, {
    status: 307,
    headers: { 'Cache-Control': REDIRECT_CACHE },
  });
}

export async function GET(request) {
  const blockId = request.nextUrl.searchParams.get('blockId');

  if (!blockId || !UUID_PATTERN.test(blockId)) {
    return NextResponse.json({ error: 'Invalid blockId' }, { status: 400 });
  }

  let url;
  try {
    url = await resolveAssetUrl(blockId);
  } catch (error) {
    if (error?.status === 404) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }
    // Rate limited or Notion down: 503 + Retry-After tells crawlers to come
    // back later instead of recording a broken image.
    return NextResponse.json(
      { error: 'Asset temporarily unavailable' },
      { status: 503, headers: { 'Retry-After': '120', 'Cache-Control': 'no-store' } },
    );
  }

  if (!url) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
  }

  let upstream;
  try {
    upstream = await fetch(url, { cache: 'no-store' });
  } catch (error) {
    return redirectTo(url);
  }
  if (!upstream.ok || !upstream.body) {
    return redirectTo(url);
  }

  const length = Number(upstream.headers.get('content-length'));
  if (!Number.isFinite(length) || length <= 0 || length > MAX_PROXY_BYTES) {
    // Unknown or too large to stream through the CDN: fall back to redirecting.
    upstream.body.cancel?.();
    return redirectTo(url);
  }

  const headers = new Headers({
    'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
    'Content-Length': String(length),
    'Cache-Control': CDN_CACHE,
    'X-Content-Type-Options': 'nosniff',
  });
  const disposition = upstream.headers.get('content-disposition');
  if (disposition) headers.set('Content-Disposition', disposition);

  return new Response(upstream.body, { status: 200, headers });
}

export const dynamic = 'force-dynamic';
