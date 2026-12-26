'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from './theme-toggle';
import TranslateToggle from './translate-toggle';
import { SITE_NAME } from '../lib/site';
import styles from './site-chrome.module.css';

export default function SiteHeader() {
  const pathname = usePathname();
  const isPosts = pathname === '/' || pathname.startsWith('/article') || pathname.startsWith('/tag');
  const isAbout = pathname === '/about';

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">~/</span>
          {SITE_NAME}
        </Link>
        <nav className={styles.nav} aria-label="주 메뉴">
          <Link
            href="/"
            className={[styles.navLink, isPosts ? styles.navLinkActive : ''].join(' ')}
            aria-current={pathname === '/' ? 'page' : undefined}
          >
            글
          </Link>
          <Link
            href="/about"
            className={[styles.navLink, isAbout ? styles.navLinkActive : ''].join(' ')}
            aria-current={isAbout ? 'page' : undefined}
          >
            소개
          </Link>
          <a href="/rss.xml" className={styles.navLink}>
            RSS
          </a>
        </nav>
        <div className={styles.controls}>
          <TranslateToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
