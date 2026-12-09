'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import styles from '../app/index.module.css';

export default function PostList({ posts }) {
  const [order, setOrder] = useState('desc');
  const [activeTag, setActiveTag] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setOrder(params.get('sort') === 'asc' ? 'asc' : 'desc');
      setActiveTag(params.get('tag') || null);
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
    const nextTag = 'tag' in updates ? (updates.tag || null) : activeTag;
    const nextQuery = 'q' in updates ? (updates.q || '') : query;

    setOrder(nextOrder);
    setActiveTag(nextTag);
    setQuery(nextQuery);

    const params = new URLSearchParams();
    if (nextOrder === 'asc') params.set('sort', 'asc');
    if (nextTag) params.set('tag', nextTag);
    if (nextQuery) params.set('q', nextQuery);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  };

  const allTags = useMemo(() => {
    const counts = {};
    posts.forEach((p) => p.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [posts]);

  const visible = useMemo(() => {
    const filtered = posts.filter((p) => {
      const tagOk = !activeTag || p.tags.includes(activeTag);
      const q = query.trim().toLowerCase();
      const queryOk = !q
        || p.title.toLowerCase().includes(q)
        || p.summary.toLowerCase().includes(q);
      return tagOk && queryOk;
    });
    return filtered.sort((a, b) => (order === 'desc'
      ? new Date(b.date) - new Date(a.date)
      : new Date(a.date) - new Date(b.date)));
  }, [posts, activeTag, query, order]);

  const hasFilter = Boolean(activeTag || query.trim());

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.controls}>
          <input
            value={query}
            onChange={(e) => updateParams({ q: e.target.value })}
            placeholder="제목·요약 검색"
            className={styles.search}
          />
          <button
            type="button"
            className={styles.sortButton}
            onClick={() => updateParams({ sort: order === 'desc' ? 'asc' : 'desc' })}
          >
            {order === 'desc' ? '최신순 ↓' : '오래된순 ↑'}
          </button>
        </div>

        <p className={styles.sidebarLabel}>태그</p>
        <div className={styles.tags}>
          <button
            type="button"
            onClick={() => updateParams({ tag: null })}
            className={[styles.tag, activeTag ? '' : styles.tagActive].join(' ')}
          >
            <span>전체</span>
            <span className={styles.tagCount}>{posts.length}</span>
          </button>
          {allTags.map(([tag, count]) => (
            <button
              type="button"
              key={tag}
              onClick={() => updateParams({ tag: tag === activeTag ? null : tag })}
              className={[styles.tag, tag === activeTag ? styles.tagActive : ''].join(' ')}
            >
              <span>{tag}</span>
              <span className={styles.tagCount}>{count}</span>
            </button>
          ))}
        </div>
      </aside>

      <section className={styles.feed}>
        <div className={styles.feedHeader}>
          <p className={styles.count}>
            {activeTag ? `${activeTag} · ` : ''}
            {`${visible.length}개의 글`}
          </p>
          {hasFilter && (
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => updateParams({ tag: null, q: null })}
            >
              필터 초기화
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <p className={styles.empty}>조건에 맞는 글이 없습니다.</p>
        ) : (
          <ol className={styles.posts}>
            {visible.map((post) => (
              <li key={post.id} className={styles.post}>
                <Link href={`/article/${post.slug}`} prefetch={false} className={styles.postLink}>
                  <div>
                    <h3 className={styles.postTitle}>{post.title}</h3>
                    {post.summary && <p className={styles.postDescription}>{post.summary}</p>}
                  </div>
                  <div className={styles.postMeta}>
                    <time dateTime={post.date}>
                      {new Date(post.date).toLocaleDateString('ko-KR')}
                    </time>
                    {post.tags.length > 0 && (
                      <span className={styles.postTags}>{post.tags.join(' · ')}</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
