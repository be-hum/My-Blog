import { Fragment } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBlocks, getDatabase, getPageFromSlug } from '../../../lib/notion';
import Text from '../../../components/text';
import ReadingProgress from '../../../components/reading-progress';
import { renderBlock } from '../../../components/notion/renderer';
import { extractHeadings } from '../../../lib/headings';
import { buildPageSlugMap } from '../../../lib/notion-links';
import styles from '../../../styles/post.module.css';
import {
  OG_IMAGE, SITE_NAME, buildOpenGraph,
} from '../../../lib/site';

export const revalidate = 43200; // 12 hours

// Pre-render every public post at build time. Without this each article is
// rendered on first request, so a burst of visits/prefetches fans out into
// many serverless instances that all hit the Notion API at once (429).
export async function generateStaticParams() {
  const database = await getDatabase();
  return database
    .map((post) => post.properties?.slug?.rich_text?.[0]?.plain_text)
    .filter(Boolean)
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const slug = decodeURIComponent(params?.slug ?? '');
  const page = await getPageFromSlug(slug);
  if (!page?.id) notFound();

  const title = page.properties?.title?.title?.[0]?.plain_text ?? '학습일지';
  const summary = page.properties?.summary?.rich_text?.[0]?.plain_text ?? '';
  const description = summary || `${title} - ${SITE_NAME}`;
  const tags = page.properties?.tags?.multi_select?.map((t) => t.name) ?? [];
  const keywords = tags
    .map((t) => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim())
    .filter(Boolean);
  const date = page.properties?.date?.date?.start ?? page.created_time;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: `/article/${slug}` },
    openGraph: buildOpenGraph({
      title,
      description,
      type: 'article',
      url: `/article/${slug}`,
      publishedTime: date,
      modifiedTime: page.last_edited_time,
      tags,
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

function toPostLink(post) {
  const postSlug = post?.properties?.slug?.rich_text?.[0]?.plain_text;
  if (!postSlug) return null;
  return {
    slug: postSlug,
    title: post.properties?.title?.title?.[0]?.plain_text ?? '(제목 없음)',
  };
}

export default async function Page({ params }) {
  const slug = decodeURIComponent(params?.slug ?? '');
  const page = await getPageFromSlug(slug);
  if (!page?.id) notFound();
  const [blocks, database] = await Promise.all([
    getBlocks(page.id),
    getDatabase(),
  ]);
  if (!blocks) notFound();

  const postTitle = page.properties?.title?.title?.[0]?.plain_text ?? '';
  const postDate = page.properties?.date?.date?.start ?? page.created_time;
  const tags = page.properties?.tags?.multi_select?.map((t) => t.name) ?? [];
  const headings = extractHeadings(blocks);
  const pageSlugMap = buildPageSlugMap(database);
  const renderOptions = { pageSlugMap, title: postTitle };

  const currentIndex = database.findIndex((p) => p.id === page.id);
  const newerPost = currentIndex > 0 ? toPostLink(database[currentIndex - 1]) : null;
  const olderPost = currentIndex >= 0 && currentIndex < database.length - 1
    ? toPostLink(database[currentIndex + 1])
    : null;

  return (
    <>
      <ReadingProgress />
      <div id="top" className={styles.articleLayout}>
        <article className={styles.container}>
          <Link href="/" className={styles.back}>
            ← 목록으로
          </Link>
          <h1 className={styles.name}>
            <Text title={page.properties?.title?.title} />
          </h1>
          <p className={styles.meta}>
            <time dateTime={postDate}>
              {new Date(postDate).toLocaleDateString('ko-KR')}
            </time>
            {tags.length > 0 && ` · ${tags.join(', ')}`}
          </p>
          {headings.length >= 2 && (
            <nav className={[styles.toc, styles.tocInline].join(' ')} aria-label="목차">
              <p className={styles.tocTitle}>목차</p>
              <ul className={styles.tocList}>
                {headings.map((h) => (
                  <li key={h.id} className={styles[`tocLevel${h.level}`]}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <section className={styles.body}>
            {blocks.map((block) => (
              <Fragment key={block.id}>{renderBlock(block, renderOptions)}</Fragment>
            ))}
          </section>
          {(olderPost || newerPost) && (
            <nav className={styles.postNav} aria-label="글 이동">
              {olderPost ? (
                <Link href={`/article/${olderPost.slug}`} className={styles.postNavItem}>
                  <span className={styles.postNavLabel}>← 이전 글</span>
                  <span className={styles.postNavTitle}>{olderPost.title}</span>
                </Link>
              ) : <span />}
              {newerPost ? (
                <Link
                  href={`/article/${newerPost.slug}`}
                  className={[styles.postNavItem, styles.postNavNext].join(' ')}
                >
                  <span className={styles.postNavLabel}>다음 글 →</span>
                  <span className={styles.postNavTitle}>{newerPost.title}</span>
                </Link>
              ) : <span />}
            </nav>
          )}
          <div className={styles.bottomBar}>
            <Link href="/" className={styles.back}>
              ← 목록으로
            </Link>
            <a href="#top" className={styles.back}>
              ↑ 맨 위로
            </a>
          </div>
        </article>
        {headings.length >= 2 && (
          <aside className={styles.tocSidebar} aria-label="목차">
            <nav className={styles.toc}>
              <p className={styles.tocTitle}>목차</p>
              <ul className={styles.tocList}>
                {headings.map((h) => (
                  <li key={h.id} className={styles[`tocLevel${h.level}`]}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
      </div>
    </>
  );
}
