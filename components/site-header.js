import Link from 'next/link';
import ThemeToggle from './theme-toggle';
import TranslateToggle from './translate-toggle';
import { SITE_NAME } from '../lib/site';
import styles from './site-chrome.module.css';

export default function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          {SITE_NAME}
        </Link>
        <nav className={styles.nav} aria-label="주 메뉴">
          <Link href="/about" className={styles.navLink}>
            About
          </Link>
          <a href="/rss.xml" className={styles.navLink}>
            RSS
          </a>
          <TranslateToggle />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
