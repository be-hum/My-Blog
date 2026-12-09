import Link from 'next/link';
import { SITE_NAME } from '../lib/site';
import styles from './site-chrome.module.css';

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <span>{`© ${new Date().getFullYear()} ${SITE_NAME}`}</span>
      <div className={styles.footerLinks}>
        <Link href="/about">About</Link>
        <a href="/rss.xml">RSS</a>
        <a href="/sitemap.xml">Sitemap</a>
      </div>
    </footer>
  );
}
