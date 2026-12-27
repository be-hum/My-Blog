'use client';

import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { usePathname } from 'next/navigation';
import { TRANSLATE_TARGETS, hasKorean, needsTranslation } from '../lib/translation';
import styles from './site-chrome.module.css';

const STORAGE_KEY = 'translate-target';
const SKIP_SELECTOR = 'pre, code, script, style, textarea, input, [data-no-translate]';
const BATCH_SIZE = 40;
const BATCH_CHAR_LIMIT = 8000;
const MAX_PARALLEL_BATCHES = 3;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 3000;

function readStoredTarget() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return TRANSLATE_TARGETS.includes(stored) ? stored : null;
  } catch {
    return null;
  }
}

function storeTarget(target) {
  try {
    if (target) window.localStorage.setItem(STORAGE_KEY, target);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is reloaded.
  }
}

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

async function requestTranslations(texts, target) {
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, target }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.translations ?? [];
  } catch {
    return [];
  }
}

export default function TranslateToggle() {
  const pathname = usePathname();
  const [target, setTarget] = useState(null); // 'en' | 'ko' | null (as written)
  const [loading, setLoading] = useState(false);
  const targetRef = useRef(null);
  const recordsRef = useRef(new WeakMap()); // text node -> { original, shown }
  const cacheRef = useRef(new Map()); // `${target}:${original}` -> translation
  const pendingRef = useRef(new Set());
  const attemptsRef = useRef(new Map());

  // Brings the page in line with the chosen language. Safe to call at any time:
  // it only writes text that differs and only requests what is still missing.
  const sync = useCallback(() => {
    const root = document.getElementById('page-content');
    if (!root) return;
    const lang = targetRef.current;
    const missing = new Set();
    let waiting = false;

    const nodes = collectTextNodes(root);
    nodes.forEach((node) => {
      const record = recordsRef.current.get(node);
      // A value we did not write came from React, so it is the new original.
      if (!record || record.shown !== node.nodeValue) {
        recordsRef.current.set(node, { original: node.nodeValue, shown: node.nodeValue });
      }
    });

    // KO only touches posts written entirely in English. Anything the author
    // wrote in Korean stays word for word, English passages included.
    const isEnglishPost = () => {
      const body = nodes.filter((node) => node.parentElement.closest('[data-post-body]'));
      return body.length > 0
        && !body.some((node) => hasKorean(recordsRef.current.get(node).original));
    };
    const canTranslate = lang === 'en' || (lang === 'ko' && isEnglishPost());

    nodes.forEach((node) => {
      const record = recordsRef.current.get(node);
      const { original } = record;
      let next = original;
      const isInlineCode = Boolean(node.parentElement.closest('[data-inline-code]'));
      if (canTranslate && needsTranslation(original, lang, isInlineCode)) {
        const key = `${lang}:${original}`;
        if (cacheRef.current.has(key)) next = cacheRef.current.get(key);
        else if (pendingRef.current.has(key)) waiting = true;
        else if ((attemptsRef.current.get(key) ?? 0) < MAX_ATTEMPTS) missing.add(original);
      }

      if (node.nodeValue !== next) {
        // eslint-disable-next-line no-param-reassign
        node.nodeValue = next;
      }
      record.shown = next;
    });

    setLoading(waiting || missing.size > 0);
    if (missing.size === 0) return;

    missing.forEach((text) => pendingRef.current.add(`${lang}:${text}`));
    const queue = createBatches([...missing]);
    const runNext = async () => {
      const batch = queue.shift();
      if (!batch) return;
      const translations = await requestTranslations(batch, lang);
      const failed = [];
      batch.forEach((text, i) => {
        const key = `${lang}:${text}`;
        if (typeof translations[i] === 'string') {
          cacheRef.current.set(key, translations[i]);
          pendingRef.current.delete(key);
        } else {
          attemptsRef.current.set(key, (attemptsRef.current.get(key) ?? 0) + 1);
          failed.push(key);
        }
      });
      if (failed.length > 0) {
        setTimeout(() => {
          failed.forEach((key) => pendingRef.current.delete(key));
          sync();
        }, RETRY_DELAY_MS);
      }
      sync();
      await runNext();
    };
    for (let i = 0; i < MAX_PARALLEL_BATCHES; i += 1) runNext();
  }, []);

  const choose = useCallback((next) => {
    targetRef.current = next;
    attemptsRef.current.clear();
    setTarget(next);
    document.documentElement.lang = next ?? 'ko';
    sync();
  }, [sync]);

  useEffect(() => {
    choose(readStoredTarget());

    // Covers everything that puts new text on the page: moving to another
    // post, back/forward, and sorting or searching the list.
    const root = document.getElementById('page-content');
    if (!root) return undefined;
    let timer = null;
    const observer = new MutationObserver(() => {
      if (timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        sync();
      }, 0);
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [choose, sync]);

  // Text that failed on one page gets another chance on the next.
  useEffect(() => {
    attemptsRef.current.clear();
    sync();
  }, [pathname, sync]);

  function handleClick(lang) {
    const next = target === lang ? null : lang;
    storeTarget(next);
    choose(next);
  }

  const buttons = [
    { lang: 'en', label: 'EN', name: '영어로 보기' },
    { lang: 'ko', label: 'KO', name: '한국어로 보기' },
  ];

  return (
    <div className={styles.translateGroup} role="group" aria-label="글 언어">
      {buttons.map(({ lang, label, name }) => {
        const active = target === lang;
        const busy = active && loading;
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={active}
            aria-busy={busy}
            aria-label={name}
            onClick={() => handleClick(lang)}
            className={[styles.translateBtn, active ? styles.translateBtnActive : ''].join(' ')}
            title={`${name} (다시 누르면 원문)`}
          >
            {busy ? '…' : label}
          </button>
        );
      })}
    </div>
  );
}
