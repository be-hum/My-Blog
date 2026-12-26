'use client';

// A client component on purpose: Next embeds the rendered not-found page in the
// payload of every page. As a server component its "페이지를 찾을 수 없습니다" text
// ended up in the HTML of normal pages, where it reads like a soft 404.
import Link from 'next/link';
import styles from '../app/index.module.css';

export default function NotFoundContent() {
  return (
    <main className={styles.notFound}>
      <h1>404, 페이지를 찾을 수 없습니다</h1>
      <p className={styles.lead}>
        주소가 변경되었거나 삭제된 페이지입니다. 홈에서 다른 글을 찾아보세요.
      </p>
      <div className={styles.notFoundActions}>
        <Link href="/" className={`${styles.button} ${styles.buttonPrimary}`}>
          홈으로 돌아가기
        </Link>
        <Link href="/about" className={styles.button}>
          About 보기
        </Link>
      </div>
    </main>
  );
}
