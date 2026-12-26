import Link from 'next/link';
import { getDatabase } from '../lib/notion';
import { comparePostsDesc, formatPostDate, normalizePost } from '../lib/posts';
import styles from './index.module.css';
import PostList from '../components/post-list';
import {
  SITE_DESCRIPTION, SITE_NAME, SITE_URL, buildOpenGraph,
} from '../lib/site';

export const databaseId = process.env?.NOTION_DATABASE_ID ?? 'NOTION_DATABASE_ID';

// 12 hours — Notion content changes rarely, and ISR serves the cached page
// instantly while regenerating in the background.
export const revalidate = 43200;

export const metadata = {
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': [{ url: '/rss.xml', title: SITE_NAME }] },
  },
  openGraph: buildOpenGraph({ url: '/' }),
};

// Google reads the site name shown in search results from this, on the home page.
const websiteJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  alternateName: 'computudy-note',
  url: `${SITE_URL}/`,
  description: SITE_DESCRIPTION,
  inLanguage: 'ko-KR',
}).replace(/</g, '\\u003c');

export default async function Page() {
  const database = await getDatabase();

  const posts = database.map(normalizePost).sort(comparePostsDesc);
  const latestDate = posts[0]?.date ? formatPostDate(posts[0].date) : '—';

  return (
    <div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
      />
      <main>
        <PostList posts={posts}>
          <h1>학습일지</h1>
          <p className={styles.lead}>정리된 학습 내용을 기록하는 블로그입니다.</p>
          <dl className={styles.facts}>
            <dt>분야</dt>
            <dd>Security, Systems, AI</dd>
            <dt>최근 글</dt>
            <dd className={styles.figure}>{latestDate}</dd>
          </dl>
          <div className={styles.introLinks}>
            <Link href="/about">블로그 소개</Link>
            <a href="https://github.com/be-hum" target="_blank" rel="noreferrer noopener">
              github.com/be-hum
            </a>
          </div>
        </PostList>
      </main>
    </div>
  );
}
