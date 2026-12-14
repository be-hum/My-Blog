'use client';

import { useEffect, useState } from 'react';
import styles from '../styles/post.module.css';

export default function TableOfContents({ headings }) {
  const [activeId, setActiveId] = useState(headings[0]?.id ?? '');

  useEffect(() => {
    if (!headings?.length) return undefined;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <aside className={styles.tocWrapper} aria-label="목차">
      <nav className={styles.toc}>
        <p className={styles.tocTitle}>목차</p>
        <ul className={styles.tocList}>
          {headings.map((h) => {
            const isActive = h.id === activeId;
            return (
              <li key={h.id} className={styles[`tocLevel${h.level}`]}>
                <a
                  href={`#${h.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={isActive ? styles.tocLinkActive : undefined}
                >
                  {h.text}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
