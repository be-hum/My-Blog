import Link from 'next/link';
import { SITE_NAME } from '../lib/site';
import styles from './site-chrome.module.css';

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p className={styles.footerMark}>
          <span className={styles.brandMark} aria-hidden="true">~/</span>
          {SITE_NAME}
        </p>
        <div className={styles.footerLinks}>
          <Link href="/about">About</Link>
          <a href="/rss.xml">RSS</a>
          <a href="/sitemap.xml">Sitemap</a>
        </div>
        <p className={styles.copyright}>{`© ${new Date().getFullYear()} ${SITE_NAME}`}</p>
      </div>
    </footer>
  );
}
