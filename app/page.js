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

  return (
    <div>
      <main className={styles.container}>
        <header className={styles.header}>
          <h1>학습일지</h1>
          <p>정리된 학습 내용을 기록하는 블로그입니다.</p>
        </header>

        <PostList posts={posts} />
      </main>
    </div>
  );
}
