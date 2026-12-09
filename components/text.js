import Link from 'next/link';
import { resolveNotionHref } from '../lib/notion-links';
import styles from '../styles/post.module.css';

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
      rendered = isInternal ? (
        <Link href={link}>{content}</Link>
      ) : (
        <a href={link} target="_blank" rel="noreferrer noopener">{content}</a>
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
        style={color && color !== 'default' ? { color } : {}}
        // eslint-disable-next-line react/no-array-index-key
        key={index}
      >
        {rendered}
      </span>
    );
  });
}
