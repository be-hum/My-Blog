'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { comparePostsAsc, comparePostsDesc, formatPostDate } from '../lib/posts';
import styles from '../app/index.module.css';

// Consecutive posts of the same year share one heading, whatever the sort order.
function groupByYear(posts) {
  const groups = [];
  posts.forEach((post) => {
    const year = formatPostDate(post.date).slice(0, 4);
    const last = groups[groups.length - 1];
    if (last?.year === year) last.posts.push(post);
    else groups.push({ year, posts: [post] });
  });
  return groups;
}

export default function PostList({
  posts, initialTag = null, tagCounts = null, children,
}) {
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
  // Only the unfiltered newest-first index points at its latest post.
  const latestId = !hasFilter && order === 'desc' && visible.length > 1 ? visible[0].id : null;
  const years = useMemo(() => groupByYear(visible), [visible]);

  return (
    <div className={styles.layout}>
      <div className={styles.side}>
        <header className={styles.intro}>{children}</header>

        <input
          type="search"
          name="q"
          value={query}
          onChange={(e) => updateParams({ q: e.target.value })}
          placeholder="제목이나 요약으로 찾기"
          aria-label="글 제목 및 요약 검색"
          className={styles.search}
        />

        <nav aria-label="태그 필터">
          <p className={styles.tagsHead}>{`태그 ${allTags.length}개`}</p>
          <ul className={styles.tags}>
            <li>
              <Link
                href="/"
                aria-current={initialTag ? undefined : 'page'}
                className={[styles.tag, initialTag ? '' : styles.tagActive].join(' ')}
              >
                <span>전체</span>
                {!tagCounts && <span className={styles.figure}>{posts.length}</span>}
              </Link>
            </li>
            {allTags.map(([tag, count]) => (
              <li key={tag}>
                <Link
                  href={`/tag/${encodeURIComponent(tag)}`}
                  aria-current={tag === initialTag ? 'page' : undefined}
                  className={[styles.tag, tag === initialTag ? styles.tagActive : ''].join(' ')}
                >
                  <span>{tag}</span>
                  <span className={styles.figure}>{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <section className={styles.sheet} aria-label="글 목록">
        <div className={styles.sheetHead}>
          <p aria-live="polite">{`글 ${visible.length}편`}</p>
          <div className={styles.sheetActions}>
            {hasFilter && (
              initialTag ? (
                <Link href="/" className={styles.button}>전체 글 보기</Link>
              ) : (
                <button
                  type="button"
                  className={styles.button}
                  onClick={() => updateParams({ q: null })}
                >
                  검색 지우기
                </button>
              )
            )}
            <button
              type="button"
              className={styles.button}
              aria-pressed={order === 'asc'}
              aria-label={order === 'desc' ? '정렬: 최신순 (오래된순으로 전환)' : '정렬: 오래된순 (최신순으로 전환)'}
              onClick={() => updateParams({ sort: order === 'desc' ? 'asc' : 'desc' })}
            >
              {order === 'desc' ? '최신순' : '오래된순'}
            </button>
          </div>
        </div>

        {visible.length === 0 && (
          <p className={styles.empty}>조건에 맞는 글이 없습니다.</p>
        )}

        {years.map(({ year, posts: yearPosts }) => (
          <section key={year} className={styles.year}>
            <div className={styles.yearHead}>
              <h2>{year}</h2>
              <span className={styles.yearCount}>{`${yearPosts.length}편`}</span>
            </div>
            <ol className={styles.rows}>
              {yearPosts.map((post) => (
                <li key={post.id}>
                  <Link
                    href={`/article/${post.slug}`}
                    prefetch={false}
                    className={[styles.row, post.id === latestId ? styles.rowLatest : ''].join(' ')}
                  >
                    <time dateTime={post.date} className={styles.rowDate}>
                      {formatPostDate(post.date).slice(5)}
                    </time>
                    <div className={styles.rowBody}>
                      <h3 className={styles.rowTitle}>{post.title}</h3>
                      {post.summary && (
                        <p className={styles.rowSummary}>{post.summary}</p>
                      )}
                    </div>
                    <div className={styles.rowMeta}>
                      {post.series}
                      {post.tags.length > 0 && (
                        <span className={styles.rowTags}>{post.tags.join(', ')}</span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </section>
    </div>
  );
}
