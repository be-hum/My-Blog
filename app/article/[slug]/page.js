import { Fragment } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBlocks, getDatabase, getPageFromSlug } from '../../../lib/notion';
import Text from '../../../components/text';
import ReadingProgress from '../../../components/reading-progress';
import { renderBlock } from '../../../components/notion/renderer';
import { extractHeadings } from '../../../lib/headings';
import { buildPageSlugMap } from '../../../lib/notion-links';
import { comparePostsDesc, normalizePost } from '../../../lib/posts';
import styles from '../../../styles/post.module.css';
import {
  OG_IMAGE, SITE_NAME, SITE_URL, buildOpenGraph,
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
  // Same encoding as the sitemap, so canonical and sitemap URLs match exactly.
  const path = `/article/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: buildOpenGraph({
      title,
      description,
      type: 'article',
      url: path,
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

export default async function Page({ params }) {
  const slug = decodeURIComponent(params?.slug ?? '');
  const page = await getPageFromSlug(slug);
  if (!page?.id) notFound();
  const [blocks, database] = await Promise.all([
    getBlocks(page.id),
    getDatabase(),
  ]);
  if (!blocks) notFound();

  const currentPost = normalizePost(page);
  const allPosts = database.map(normalizePost).filter((p) => p.slug).sort(comparePostsDesc);
  const headings = extractHeadings(blocks);
  const pageSlugMap = buildPageSlugMap(database);
  const renderOptions = { pageSlugMap, title: currentPost.title };

  let seriesPosts = [];
  let seriesIndex = -1;
  let prevPost = null;
  let nextPost = null;

  if (currentPost.series) {
    seriesPosts = allPosts
      .filter((p) => p.series === currentPost.series)
      .sort((a, b) => (
        (a.seriesOrder ?? Number.MAX_SAFE_INTEGER)
          - (b.seriesOrder ?? Number.MAX_SAFE_INTEGER)
        || a.createdTime.localeCompare(b.createdTime)
      ));
    seriesIndex = seriesPosts.findIndex((p) => p.slug === currentPost.slug);
    prevPost = seriesIndex > 0 ? seriesPosts[seriesIndex - 1] : null;
    nextPost = seriesIndex >= 0 && seriesIndex < seriesPosts.length - 1
      ? seriesPosts[seriesIndex + 1]
      : null;
  } else {
    const dateIndex = allPosts.findIndex((p) => p.slug === currentPost.slug);
    prevPost = dateIndex >= 0 && dateIndex < allPosts.length - 1
      ? allPosts[dateIndex + 1]
      : null;
    nextPost = dateIndex > 0 ? allPosts[dateIndex - 1] : null;
  }

  const url = `${SITE_URL}/article/${encodeURIComponent(currentPost.slug || slug)}`;
  const summary = page.properties?.summary?.rich_text?.[0]?.plain_text;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: currentPost.title,
    ...(summary ? { description: summary } : {}),
    datePublished: currentPost.date,
    dateModified: page.last_edited_time,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: `${SITE_URL}${OG_IMAGE.url}`,
    inLanguage: 'ko-KR',
    ...(currentPost.tags.length > 0 ? { keywords: currentPost.tags.join(', ') } : {}),
    author: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ReadingProgress />
      <div id="top" className={styles.articleLayout}>
        <div className={styles.articleMain}>
          <header className={styles.articleHeader}>
            <Link href="/" className={styles.back}>
              ← 목록으로
            </Link>
            <h1 className={styles.name}>
              <Text title={page.properties?.title?.title} />
            </h1>
            {currentPost.series && seriesIndex >= 0 && (
              <p className={styles.seriesBadge}>
                {`시리즈: ${currentPost.series} (${seriesIndex + 1}/${seriesPosts.length})`}
              </p>
            )}
            <div className={styles.meta}>
              <time dateTime={currentPost.date}>
                {new Date(currentPost.date).toLocaleDateString('ko-KR')}
              </time>
              {currentPost.tags.length > 0 && (
                <div className={styles.metaTags}>
                  {currentPost.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/tag/${encodeURIComponent(tag)}`}
                      className={styles.metaTagLink}
                    >
                      {`#${tag}`}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </header>

          {headings.length >= 2 && (
            <aside className={styles.tocWrapper} aria-label="목차">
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

          <article className={styles.container}>
            <section className={styles.body}>
              {blocks.map((block) => (
                <Fragment key={block.id}>{renderBlock(block, renderOptions)}</Fragment>
              ))}
            </section>

            {currentPost.series && seriesPosts.length > 0 && (
              <section className={styles.seriesBox} aria-label="시리즈 글 목록">
                <p className={styles.seriesBoxTitle}>{`시리즈: ${currentPost.series}`}</p>
                <ol className={styles.seriesList}>
                  {seriesPosts.map((item) => (
                    <li key={item.id} className={styles.seriesItem}>
                      {item.slug === currentPost.slug ? (
                        <strong className={styles.seriesCurrent}>{item.title}</strong>
                      ) : (
                        <Link href={`/article/${item.slug}`}>{item.title}</Link>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {(prevPost || nextPost) && (
              <nav className={styles.postNav} aria-label="글 이동">
                {prevPost ? (
                  <Link href={`/article/${prevPost.slug}`} className={styles.postNavItem}>
                    <span className={styles.postNavLabel}>
                      {currentPost.series ? '← 이전 편' : '← 이전 글'}
                    </span>
                    <span className={styles.postNavTitle}>{prevPost.title}</span>
                  </Link>
                ) : <span />}
                {nextPost ? (
                  <Link
                    href={`/article/${nextPost.slug}`}
                    className={[styles.postNavItem, styles.postNavNext].join(' ')}
                  >
                    <span className={styles.postNavLabel}>
                      {currentPost.series ? '다음 편 →' : '다음 글 →'}
                    </span>
                    <span className={styles.postNavTitle}>{nextPost.title}</span>
                  </Link>
                ) : <span />}
              </nav>
            )}

            <div className={styles.bottomBar}>
              <a href="#top" className={styles.back}>
                ↑ 맨 위로
              </a>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
