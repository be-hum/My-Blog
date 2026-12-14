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
  const gridPosts = showFeatured ? visible.slice(1) : visible;

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.controls}>
          <input
            type="search"
            value={query}
            onChange={(e) => updateParams({ q: e.target.value })}
            placeholder="제목·요약 검색"
            aria-label="글 제목 및 요약 검색"
            className={styles.search}
          />
          <button
            type="button"
            className={styles.sortButton}
            aria-pressed={order === 'asc'}
            aria-label={order === 'desc' ? '정렬: 최신순 (오래된순으로 전환)' : '정렬: 오래된순 (최신순으로 전환)'}
            onClick={() => updateParams({ sort: order === 'desc' ? 'asc' : 'desc' })}
          >
            {order === 'desc' ? '최신순 ↓' : '오래된순 ↑'}
          </button>
        </div>

        <p className={styles.sidebarLabel}>태그</p>
        <div className={styles.tags}>
          <Link
            href="/"
            aria-current={initialTag ? undefined : 'page'}
            className={[styles.tag, initialTag ? '' : styles.tagActive].join(' ')}
          >
            <span>전체</span>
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
      </aside>

      <section className={styles.feed}>
        <div className={styles.feedHeader}>
          <p className={styles.count} aria-live="polite">
            {initialTag ? `${initialTag} · ` : ''}
            {`${visible.length}개의 글`}
          </p>
          {hasFilter && (
            initialTag ? (
              <Link href="/" className={styles.resetButton}>
                전체 글 보기
              </Link>
            ) : (
              <button
                type="button"
                className={styles.resetButton}
                onClick={() => updateParams({ q: null })}
              >
                필터 초기화
              </button>
            )
          )}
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
                </div>
                <h2 className={styles.featuredTitle}>{featuredPost.title}</h2>
                {featuredPost.summary && (
                  <p className={styles.featuredSummary}>{featuredPost.summary}</p>
                )}
                <div className={styles.postMeta}>
                  <div className={styles.postMetaLeft}>
                    <time dateTime={featuredPost.date} className={styles.postDate}>
                      {formatPostDate(featuredPost.date)}
                    </time>
                    <TagChips tags={featuredPost.tags} limit={3} />
                  </div>
                  <span className={styles.readMore} aria-hidden="true">
                    Read note →
                  </span>
                </div>
              </Link>
            )}

            <ol className={styles.posts}>
              {gridPosts.map((post) => (
                <li key={post.id} className={styles.post}>
                  <Link href={`/article/${post.slug}`} prefetch={false} className={styles.postLink}>
                    <div>
                      {post.series && (
                        <p className={styles.postSeries}>{post.series}</p>
                      )}
                      <h2 className={styles.postTitle}>{post.title}</h2>
                      {post.summary && <p className={styles.postDescription}>{post.summary}</p>}
                    </div>
                    <div className={styles.postMeta}>
                      <time dateTime={post.date} className={styles.postDate}>
                        {formatPostDate(post.date)}
                      </time>
                      <TagChips tags={post.tags} limit={2} />
                    </div>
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
