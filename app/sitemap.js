import { getDatabase, getLatestEditedTime, getPageBySlugAnyType } from '../lib/notion';
import { SITE_URL } from '../lib/site';

export const revalidate = 3600; // 1 hour — new posts reach crawlers quickly

export default async function sitemap() {
  const database = await getDatabase();

  const posts = database
    .map((post) => ({
      slug: post.properties?.slug?.rich_text?.[0]?.plain_text,
      lastModified: post.last_edited_time,
    }))
    .filter((post) => post.slug)
    .map((post) => ({
      url: `${SITE_URL}/article/${encodeURIComponent(post.slug)}`,
      lastModified: post.lastModified,
    }));

  // /tag/<tag> pages are indexable (own canonical + metadata), so list them
  // too. A tag page changes whenever one of its posts changes.
  const tagModified = new Map();
  database.forEach((post) => {
    const edited = post.last_edited_time;
    post.properties?.tags?.multi_select?.forEach(({ name }) => {
      if (!name) return;
      const prev = tagModified.get(name);
      if (!prev || Date.parse(edited) > Date.parse(prev)) tagModified.set(name, edited);
    });
  });
  const tags = Array.from(tagModified, ([name, lastModified]) => ({
    url: `${SITE_URL}/tag/${encodeURIComponent(name)}`,
    lastModified,
  }));

  let aboutModified;
  try {
    const about = await getPageBySlugAnyType('about');
    aboutModified = about?.last_edited_time;
  } catch (e) {
    aboutModified = undefined;
  }

  return [
    { url: SITE_URL, lastModified: getLatestEditedTime(database) ?? new Date() },
    { url: `${SITE_URL}/about`, lastModified: aboutModified ?? new Date() },
    ...posts,
    ...tags,
  ];
}
