import { SITE_URL } from '../lib/site';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // The translate endpoint only answers POSTs from the page itself.
      // /api/notion-asset stays crawlable: it serves the post images.
      disallow: '/api/translate',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
