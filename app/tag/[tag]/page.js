import { notFound } from 'next/navigation';
import { getDatabase } from '../../../lib/notion';
import { comparePostsDesc, normalizePost } from '../../../lib/posts';
import PostList from '../../../components/post-list';
import { SITE_NAME, buildOpenGraph } from '../../../lib/site';
import styles from '../../index.module.css';

export const revalidate = 43200;

export async function generateStaticParams() {
  const database = await getDatabase();
  const tagSet = new Set();
  database.forEach((post) => {
    post.properties?.tags?.multi_select?.forEach((t) => {
      if (t.name) tagSet.add(t.name);
    });
  });
  return Array.from(tagSet).map((tag) => ({ tag }));
}

export async function generateMetadata({ params }) {
  const tag = decodeURIComponent(params?.tag ?? '');
  const encoded = encodeURIComponent(tag);
  return {
    title: `#${tag}`,
    description: `${tag} 태그 글 목록 - ${SITE_NAME}`,
    alternates: { canonical: `/tag/${encoded}` },
    openGraph: buildOpenGraph({
      title: `#${tag} | ${SITE_NAME}`,
      description: `${tag} 태그 글 목록`,
      url: `/tag/${encoded}`,
    }),
  };
}

export default async function TagPage({ params }) {
  const tag = decodeURIComponent(params?.tag ?? '');
  const database = await getDatabase();
  const allPosts = database.map(normalizePost).sort(comparePostsDesc);

  const counts = {};
  allPosts.forEach((p) => p.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
  const tagCounts = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  const filtered = allPosts.filter((p) => p.tags.includes(tag));
  if (filtered.length === 0) notFound();

  return (
    <div>
      <main className={styles.container}>
        <header className={styles.tagHeader}>
          <p className={styles.heroEyebrow}>
            <span className={styles.heroPrompt} aria-hidden="true">~/</span>
            <span>{`tag / ${tag}`}</span>
          </p>
          <h1>{tag}</h1>
          <p className={styles.heroDesc}>{`${filtered.length}개의 관련 글이 있습니다.`}</p>
        </header>

        <PostList posts={filtered} initialTag={tag} tagCounts={tagCounts} />
      </main>
    </div>
  );
}
