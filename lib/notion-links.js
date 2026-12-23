import { LEGACY_SITE_URL, SITE_URL } from './site';

const OWN_HOSTS = new Set([SITE_URL, LEGACY_SITE_URL].map((url) => new URL(url).hostname));

// Links to this blog, including its former address, become site-relative so
// crawlers never meet an internal link that redirects.
function toOwnPath(url) {
  try {
    const parsed = new URL(url);
    if (!OWN_HOSTS.has(parsed.hostname)) return null;
    const path = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${path}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

// Link text that spells out the former address should show the current one.
export function replaceLegacyUrl(text) {
  return text.replaceAll(LEGACY_SITE_URL, SITE_URL);
}

export function normalizeNotionId(id) {
  return String(id ?? '').replaceAll('-', '').toLowerCase();
}

export function buildPageSlugMap(database = []) {
  const map = {};
  database.forEach((post) => {
    const slug = post?.properties?.slug?.rich_text?.[0]?.plain_text;
    if (post?.id && slug) {
      map[normalizeNotionId(post.id)] = slug;
    }
  });
  return map;
}

export function resolveNotionHref(url, pageSlugMap, mentionPageId) {
  const ownPath = toOwnPath(url);
  if (ownPath) return ownPath;

  if (!pageSlugMap) return url;

  if (mentionPageId) {
    const slug = pageSlugMap[normalizeNotionId(mentionPageId)];
    if (slug) return `/article/${slug}`;
  }

  if (!url) return url;

  let pathname = '';
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith('notion.so') && !parsed.hostname.endsWith('notion.site')) {
      return url;
    }
    pathname = parsed.pathname;
  } catch {
    pathname = url;
  }

  const compact = pathname.replaceAll('-', '');
  const match = compact.match(/([0-9a-f]{32})(?:[?#]|$)/i);
  if (match) {
    const slug = pageSlugMap[match[1].toLowerCase()];
    if (slug) return `/article/${slug}`;
  }

  return url;
}
