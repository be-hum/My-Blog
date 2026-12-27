import Link from 'next/link';
import { replaceLegacyUrl, resolveNotionHref } from '../lib/notion-links';
import styles from '../styles/post.module.css';

const NOTION_COLORS = new Set([
  'gray',
  'brown',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'red',
]);

function getColorStyle(color) {
  if (!color || color === 'default') return undefined;
  if (color.endsWith('_background')) {
    const base = color.slice(0, -'_background'.length);
    if (!NOTION_COLORS.has(base)) return undefined;
    return {
      backgroundColor: `var(--notion-${base}-bg)`,
      padding: '0.08em 0.3em',
      borderRadius: '4px',
    };
  }
  if (!NOTION_COLORS.has(color)) return undefined;
  return { color: `var(--notion-${color})` };
}

export default function Text({ title, pageSlugMap }) {
  if (!title) {
    return null;
  }
  return title.map((value, index) => {
    if (!value) return null;

    const {
      annotations = {}, text, plain_text: plainText, href, mention,
    } = value;
    const {
      bold, code, color, italic, strikethrough, underline,
    } = annotations;

    const content = text?.content ?? plainText ?? '';
    const rawLink = text?.link?.url ?? href ?? null;
    const mentionPageId = mention?.type === 'page' ? mention.page?.id : null;
    const link = resolveNotionHref(rawLink, pageSlugMap, mentionPageId);
    const isInternal = typeof link === 'string' && link.startsWith('/');

    let rendered = content;
    if (link) {
      const label = replaceLegacyUrl(content);
      rendered = isInternal ? (
        <Link href={link}>{label}</Link>
      ) : (
        <a href={link} target="_blank" rel="noreferrer noopener">{label}</a>
      );
    }

    return (
      <span
        className={[
          bold ? styles.bold : '',
          code ? styles.code : '',
          italic ? styles.italic : '',
          strikethrough ? styles.strikethrough : '',
          underline ? styles.underline : '',
        ].join(' ')}
        style={getColorStyle(color)}
        data-inline-code={code ? '' : undefined}
        // eslint-disable-next-line react/no-array-index-key
        key={index}
      >
        {rendered}
      </span>
    );
  });
}
