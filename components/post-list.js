'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { comparePostsAsc, comparePostsDesc, formatPostDate } from '../lib/posts';
import styles from '../app/index.module.css';

function TagChips({ tags, limit = 2 }) {
  if (!tags?.length) return null;
  const shown = tags.slice(0, limit);
  const extra = tags.length - shown.length;
  return (
    <div className={styles.postTagList}>
      {shown.map((tag) => (
        <span key={tag} className={styles.postTagChip}>
          {tag}
        </span>
      ))}
      {extra > 0 && (
        <span className={styles.postTagMore}>{`+${extra}`}</span>
      )}
    </div>
  );
}

export default function PostList({ posts, initialTag = null, tagCounts = null }) {
  const [order, setOrder] = useState('desc');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setOrder(params.get('sort') === 'asc' ? 'asc' : 'desc');
      setQuery(params.get('q') || '');
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const updateParams = (updates) => {
    let nextOrder = order;
    if ('sort' in updates) {
      nextOrder = updates.sort === 'asc' ? 'asc' : 'desc';
    }
    const nextQuery = 'q' in updates ? (updates.q || '') : query;

    setOrder(nextOrder);
    setQuery(nextQuery);

    const params = new URLSearchParams();
    if (nextOrder === 'asc') params.set('sort', 'asc');
    if (nextQuery) params.set('q', nextQuery);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  };

  const allTags = useMemo(() => {
    if (tagCounts) return tagCounts;
    const counts = {};
    posts.forEach((p) => p.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [posts, tagCounts]);

  const totalCount = useMemo(() => {
    if (!tagCounts) return posts.length;
    return tagCounts.reduce((max, [, c]) => Math.max(max, c), posts.length);
  }, [tagCounts, posts.length]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = posts.filter((p) => (
      !q
      || p.title.toLowerCase().includes(q)
      || p.summary.toLowerCase().includes(q)
    ));
    return [...filtered].sort(order === 'desc' ? comparePostsDesc : comparePostsAsc);
  }, [posts, query, order]);

  const hasFilter = Boolean(initialTag || query.trim());
  const showFeatured = !hasFilter && order === 'desc' && visible.length > 1;
  const featuredPost = showFeatured ? visible[0] : null;
  const listPosts = showFeatured ? visible.slice(1) : visible;

  return (
    <div className={styles.archive}>
      <section className={styles.toolbar} aria-label="글 필터 및 검색">
        <div className={styles.toolbarTop}>
          <div className={styles.searchWrap}>
            <span className={styles.searchPrompt} aria-hidden="true">/</span>
            <input
              type="search"
              value={query}
              onChange={(e) => updateParams({ q: e.target.value })}
              placeholder="filter by title or summary..."
              aria-label="글 제목 및 요약 검색"
              className={styles.search}
            />
          </div>
          <div className={styles.toolbarActions}>
            <button
              type="button"
              className={styles.sortButton}
              aria-pressed={order === 'asc'}
              aria-label={order === 'desc' ? '정렬: 최신순 (오래된순으로 전환)' : '정렬: 오래된순 (최신순으로 전환)'}
              onClick={() => updateParams({ sort: order === 'desc' ? 'asc' : 'desc' })}
            >
              {order === 'desc' ? 'date: desc ↓' : 'date: asc ↑'}
            </button>
            {hasFilter && (
              initialTag ? (
                <Link href="/" className={styles.resetButton}>
                  clear
                </Link>
              ) : (
                <button
                  type="button"
                  className={styles.resetButton}
                  onClick={() => updateParams({ q: null })}
                >
                  clear
                </button>
              )
            )}
          </div>
        </div>

        <div className={styles.tags} role="navigation" aria-label="태그 필터">
          <Link
            href="/"
            aria-current={initialTag ? undefined : 'page'}
            className={[styles.tag, initialTag ? '' : styles.tagActive].join(' ')}
          >
            <span>all</span>
            {!tagCounts && <span className={styles.tagCount}>{totalCount}</span>}
          </Link>
          {allTags.map(([tag, count]) => (
            <Link
              key={tag}
              href={`/tag/${encodeURIComponent(tag)}`}
              aria-current={tag === initialTag ? 'page' : undefined}
              className={[styles.tag, tag === initialTag ? styles.tagActive : ''].join(' ')}
            >
              <span>{tag}</span>
              <span className={styles.tagCount}>{count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.feed}>
        <div className={styles.feedHeader}>
          <p className={styles.count} aria-live="polite">
            {initialTag ? `${initialTag} · ` : ''}
            {`${visible.length} entries`}
          </p>
          <span className={styles.feedColHint} aria-hidden="true">
            DATE / WRITEUP
          </span>
        </div>

        {visible.length === 0 ? (
          <p className={styles.empty}>조건에 맞는 글이 없습니다.</p>
        ) : (
          <>
            {featuredPost && (
              <Link
                href={`/article/${featuredPost.slug}`}
                prefetch={false}
                className={styles.featuredCard}
              >
                <div className={styles.featuredTop}>
                  <span className={styles.latestBadge}>LATEST</span>
                  {featuredPost.series && (
                    <span className={styles.postSeries}>{featuredPost.series}</span>
                  )}
                  <time dateTime={featuredPost.date} className={styles.postDate}>
                    {formatPostDate(featuredPost.date)}
                  </time>
                </div>
                <h2 className={styles.featuredTitle}>{featuredPost.title}</h2>
                {featuredPost.summary && (
                  <p className={styles.featuredSummary}>{featuredPost.summary}</p>
                )}
                <div className={styles.featuredBottom}>
                  <TagChips tags={featuredPost.tags} limit={4} />
                  <span className={styles.readMore} aria-hidden="true">
                    read →
                  </span>
                </div>
              </Link>
            )}

            <ol className={styles.indexList}>
              {listPosts.map((post) => (
                <li key={post.id} className={styles.indexItem}>
                  <Link href={`/article/${post.slug}`} prefetch={false} className={styles.indexLink}>
                    <time dateTime={post.date} className={styles.indexDate}>
                      {formatPostDate(post.date)}
                    </time>
                    <div className={styles.indexBody}>
                      <div className={styles.indexTitleRow}>
                        {post.series && (
                          <span className={styles.postSeries}>{post.series}</span>
                        )}
                        <h2 className={styles.indexTitle}>{post.title}</h2>
                      </div>
                      {post.summary && (
                        <p className={styles.indexSummary}>{post.summary}</p>
                      )}
                      {post.tags.length > 0 && (
                        <div className={styles.indexTags}>
                          <TagChips tags={post.tags} limit={3} />
                        </div>
                      )}
                    </div>
                    <span className={styles.indexArrow} aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
