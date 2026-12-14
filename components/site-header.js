'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from './theme-toggle';
import TranslateToggle from './translate-toggle';
import { SITE_NAME } from '../lib/site';
import styles from './site-chrome.module.css';

export default function SiteHeader() {
  const pathname = usePathname();
  const isAbout = pathname === '/about';

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandPrompt} aria-hidden="true">~/</span>
          {SITE_NAME}
        </Link>
        <nav className={styles.nav} aria-label="주 메뉴">
          <Link
            href="/about"
            className={[styles.navLink, isAbout ? styles.navLinkActive : ''].join(' ')}
            aria-current={isAbout ? 'page' : undefined}
          >
            About
          </Link>
          <a href="/rss.xml" className={[styles.navLink, styles.navRss].join(' ')}>
            RSS
          </a>
          <TranslateToggle />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
