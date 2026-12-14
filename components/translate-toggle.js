'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './site-chrome.module.css';

const SKIP_SELECTOR = 'pre, code, script, style, textarea, input, [data-no-translate]';
const BATCH_SIZE = 40;
const BATCH_CHAR_LIMIT = 8000;

function collectTextNodes(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    const parent = current.parentElement;
    if (parent && !parent.closest(SKIP_SELECTOR) && current.nodeValue?.trim()) {
      nodes.push(current);
    }
    current = walker.nextNode();
  }
  return nodes;
}

function createBatches(strings) {
  const batches = [];
  let current = [];
  let chars = 0;

  strings.forEach((str) => {
    const tooManyItems = current.length >= BATCH_SIZE;
    const tooManyChars = current.length > 0 && chars + str.length > BATCH_CHAR_LIMIT;
    if (tooManyItems || tooManyChars) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(str);
    chars += str.length;
  });

  if (current.length > 0) batches.push(current);
  return batches;
}

export default function TranslateToggle() {
  const pathname = usePathname();
  const [mode, setMode] = useState('original'); // 'original' | 'en' | 'ko'
  const [loadingTarget, setLoadingTarget] = useState(null); // 'en' | 'ko' | null
  const loading = loadingTarget !== null;
  const originalsRef = useRef(new WeakMap());
  const cacheRef = useRef(new Map());

  useEffect(() => {
    setMode('original');
    setLoadingTarget(null);
    originalsRef.current = new WeakMap();
  }, [pathname]);

  async function applyTranslation(target) {
    const root = document.getElementById('page-content');
    if (!root) return;

    const nodes = collectTextNodes(root);
    nodes.forEach((node) => {
      if (!originalsRef.current.has(node)) {
        originalsRef.current.set(node, node.nodeValue);
      }
    });

    if (target === 'original') {
      nodes.forEach((node) => {
        const original = originalsRef.current.get(node);
        if (typeof original === 'string') {
          // eslint-disable-next-line no-param-reassign
          node.nodeValue = original;
        }
      });
      setMode('original');
      return;
    }

    const missing = [];
    const seen = new Set();
    nodes.forEach((node) => {
      const original = originalsRef.current.get(node) ?? node.nodeValue;
      const cacheKey = `${target}:${original}`;
      if (!cacheRef.current.has(cacheKey) && !seen.has(original)) {
        seen.add(original);
        missing.push(original);
      }
    });

    if (missing.length > 0) {
      setLoadingTarget(target);
      try {
        const batches = createBatches(missing);
        const results = await Promise.all(
          batches.map(async (batch) => {
            const res = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ texts: batch, target }),
            });
            if (!res.ok) throw new Error('Translate request failed');
            const data = await res.json();
            return data.translations ?? batch;
          }),
        );

        let idx = 0;
        batches.forEach((batch, bIdx) => {
          batch.forEach((original, i) => {
            cacheRef.current.set(`${target}:${original}`, results[bIdx]?.[i] ?? original);
            idx += 1;
          });
        });
        if (idx === 0) return;
      } catch {
        setLoadingTarget(null);
        return;
      }
      setLoadingTarget(null);
    }

    nodes.forEach((node) => {
      const original = originalsRef.current.get(node) ?? node.nodeValue;
      const translated = cacheRef.current.get(`${target}:${original}`);
      if (typeof translated === 'string') {
        // eslint-disable-next-line no-param-reassign
        node.nodeValue = translated;
      }
    });
    setMode(target);
  }

  return (
    <div className={styles.translateGroup} role="group" aria-label="페이지 번역">
      <button
        type="button"
        disabled={loading}
        aria-pressed={mode === 'en'}
        aria-busy={loadingTarget === 'en'}
        aria-label="영어로 번역"
        onClick={() => applyTranslation(mode === 'en' ? 'original' : 'en')}
        className={[styles.translateBtn, mode === 'en' ? styles.translateBtnActive : ''].join(' ')}
        title="영어로 번역 (다시 누르면 원문)"
      >
        {loadingTarget === 'en' ? '…' : 'EN'}
      </button>
      <button
        type="button"
        disabled={loading}
        aria-pressed={mode === 'ko'}
        aria-busy={loadingTarget === 'ko'}
        aria-label="한국어로 번역"
        onClick={() => applyTranslation(mode === 'ko' ? 'original' : 'ko')}
        className={[styles.translateBtn, mode === 'ko' ? styles.translateBtnActive : ''].join(' ')}
        title="한국어로 번역 (다시 누르면 원문)"
      >
        {loadingTarget === 'ko' ? '…' : 'KO'}
      </button>
    </div>
  );
}
