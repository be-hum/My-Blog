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
  const topicCount = new Set(posts.flatMap((p) => p.tags)).size;
  const latestDate = posts[0]?.date ? formatPostDate(posts[0].date) : '—';

  return (
    <div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
      />
      <main className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroGrid}>
            <div className={styles.heroIntro}>
              <p className={styles.heroEyebrow}>
                <span className={styles.heroPrompt} aria-hidden="true">$</span>
                <span>whoami · cs &amp; security research</span>
              </p>
              <h1>학습일지</h1>
              <p className={styles.heroDesc}>정리된 학습 내용을 기록하는 블로그입니다.</p>
              <div className={styles.heroLinks}>
                <Link href="/about" className={styles.heroLinkPrimary}>
                  cat ./about →
                </Link>
                <a
                  href="https://github.com/be-hum"
                  target="_blank"
                  rel="noreferrer noopener"
                  className={styles.heroLinkSecondary}
                >
                  github.com/be-hum ↗
                </a>
              </div>
            </div>

            <aside className={styles.dossier} aria-label="블로그 요약 정보">
              <div className={styles.dossierHead}>
                <span className={styles.dossierDot} aria-hidden="true" />
                <span>be-hum@computudy-note</span>
              </div>
              <dl className={styles.dossierList}>
                <div className={styles.dossierRow}>
                  <dt>focus</dt>
                  <dd>Security · Systems · AI</dd>
                </div>
                <div className={styles.dossierRow}>
                  <dt>entries</dt>
                  <dd>{`${posts.length} writeups`}</dd>
                </div>
                <div className={styles.dossierRow}>
                  <dt>topics</dt>
                  <dd>{`${topicCount} tags`}</dd>
                </div>
                <div className={styles.dossierRow}>
                  <dt>updated</dt>
                  <dd>{latestDate}</dd>
                </div>
              </dl>
            </aside>
          </div>
        </header>

        <PostList posts={posts} />
      </main>
    </div>
  );
}
