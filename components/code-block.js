'use client';

import { useMemo, useState } from 'react';
import { highlight } from 'sugar-high';
import styles from '../styles/post.module.css';

export default function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);
  const highlightedHtml = useMemo(() => highlight(code), [code]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={styles.codeWrapper}>
      <div className={styles.codeHeader}>
        <span className={styles.codeLang}>
          {language && language !== 'plain text' ? language : ''}
        </span>
        <button
          type="button"
          className={[styles.copyButton, copied ? styles.copyButtonCopied : ''].join(' ')}
          onClick={handleCopy}
          aria-label="코드 복사"
        >
          {copied ? '복사됨 ✓' : '복사'}
        </button>
      </div>
      <pre className={styles.pre}>
        {/* eslint-disable-next-line react/no-danger */}
        <code className={styles.code_block} dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
      </pre>
    </div>
  );
}
