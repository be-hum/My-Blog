import Link from 'next/link';
import { getDatabase } from '../lib/notion';
import { comparePostsDesc, normalizePost } from '../lib/posts';
import styles from './index.module.css';
import PostList from '../components/post-list';
import { SITE_NAME, buildOpenGraph } from '../lib/site';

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

export default async function Page() {
  const database = await getDatabase();

  const posts = database.map(normalizePost).sort(comparePostsDesc);
  const topicCount = new Set(posts.flatMap((p) => p.tags)).size;

  return (
    <div>
      <main className={styles.container}>
        <header className={[styles.header, styles.hero].join(' ')}>
          <p className={styles.heroEyebrow}>
            <span className={styles.heroPrompt} aria-hidden="true">$</span>
            <span>~/computudy-note · CS &amp; Security Notes</span>
          </p>
          <h1>학습일지</h1>
          <p className={styles.heroDesc}>정리된 학습 내용을 기록하는 블로그입니다.</p>
          <div className={styles.heroMeta}>
            <div className={styles.heroLinks}>
              <Link href="/about" className={styles.heroLinkPrimary}>
                About →
              </Link>
              <a
                href="https://github.com/be-hum"
                target="_blank"
                rel="noreferrer noopener"
                className={styles.heroLinkSecondary}
              >
                GitHub ↗
              </a>
            </div>
            <p className={styles.heroStats}>
              {`${posts.length} posts · ${topicCount} topics`}
            </p>
          </div>
        </header>

        <PostList posts={posts} />
      </main>
    </div>
  );
}
