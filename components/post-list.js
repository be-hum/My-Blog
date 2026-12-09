'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import styles from '../app/index.module.css';

export default function PostList({ posts }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const order = searchParams.get('sort') === 'asc' ? 'asc' : 'desc';
  const activeTag = searchParams.get('tag') || null;
  const query = searchParams.get('q') || '';

  const updateParams = (updates) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || (key === 'sort' && value === 'desc')) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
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

  return (
    <>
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

      <div className={styles.tags}>
        <button
          type="button"
          onClick={() => updateParams({ tag: null })}
          className={[styles.tag, activeTag ? '' : styles.tagActive].join(' ')}
        >
          {`전체 ${posts.length}`}
        </button>
        {allTags.map(([tag, count]) => (
          <button
            type="button"
            key={tag}
            onClick={() => updateParams({ tag: tag === activeTag ? null : tag })}
            className={[styles.tag, tag === activeTag ? styles.tagActive : ''].join(' ')}
          >
            {`${tag} ${count}`}
          </button>
        ))}
      </div>

      <p className={styles.count}>{`${visible.length}개의 글`}</p>

      <ol className={styles.posts}>
        {visible.map((post) => (
          <li key={post.id} className={styles.post}>
            <Link href={`/article/${post.slug}`} prefetch={false} className={styles.postLink}>
              <h3 className={styles.postTitle}>{post.title}</h3>
              {post.summary && <p className={styles.postDescription}>{post.summary}</p>}
              <div className={styles.postMeta}>
                <time dateTime={post.date}>
                  {new Date(post.date).toLocaleDateString('ko-KR')}
                </time>
                {post.tags.length > 0 && (
                  <div className={styles.postTags}>
                    {post.tags.map((tag) => (
                      <span key={tag} className={styles.postTag}>{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
