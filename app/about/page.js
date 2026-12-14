import { Fragment } from 'react';
import Link from 'next/link';
import { getPageBySlugAnyType, getBlocks, getDatabase } from '../../lib/notion';
import { renderBlock } from '../../components/notion/renderer';
import Text from '../../components/text';
import { buildPageSlugMap } from '../../lib/notion-links';
import styles from '../../styles/post.module.css';
import { SITE_NAME, buildOpenGraph } from '../../lib/site';

export const revalidate = 43200; // 12 hours

export const metadata = {
  title: 'About',
  alternates: { canonical: '/about' },
  openGraph: buildOpenGraph({ title: `About | ${SITE_NAME}`, url: '/about' }),
};

export default async function About() {
  const page = await getPageBySlugAnyType('about');
  if (!page) return <div>준비 중입니다.</div>;
  const [blocks, database] = await Promise.all([
    getBlocks(page.id),
    getDatabase(),
  ]);
  const title = page.properties.title?.title?.[0]?.plain_text ?? 'About';
  const renderOptions = { pageSlugMap: buildPageSlugMap(database), title };

  return (
    <main className={styles.articleLayout}>
      <article className={styles.container}>
        <div className={styles.breadcrumb}>
          <Link href="/" className={styles.back}>
            ← ~/posts
          </Link>
          <span className={styles.pathSlug} aria-hidden="true">
            /about
          </span>
        </div>
        <h1 className={styles.name}>
          <Text title={page.properties.title?.title} />
        </h1>
        <section className={styles.body}>
          {blocks.map((block) => (
            <Fragment key={block.id}>{renderBlock(block, renderOptions)}</Fragment>
          ))}
        </section>
      </article>
    </main>
  );
}
