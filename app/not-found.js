import Link from 'next/link';
import styles from './index.module.css';

export const metadata = {
  title: '페이지를 찾을 수 없습니다',
};

export default function NotFound() {
  return (
    <main className={styles.container}>
      <div className={styles.notFound}>
        <p className={styles.notFoundCode}>404</p>
        <h1 className={styles.notFoundTitle}>페이지를 찾을 수 없습니다</h1>
        <p className={styles.notFoundDesc}>
          주소가 변경되었거나 삭제된 페이지입니다. 홈에서 다른 글을 찾아보세요.
        </p>
        <div className={styles.notFoundActions}>
          <Link href="/" className={styles.notFoundPrimary}>
            홈으로 돌아가기
          </Link>
          <Link href="/about" className={styles.resetButton}>
            About 보기
          </Link>
        </div>
      </div>
    </main>
  );
}
