import { Fragment } from 'react';
import Link from 'next/link';

import Text from '../text';
import CodeBlock from '../code-block';
import { getHeadingId } from '../../lib/headings';
import { resolveNotionHref } from '../../lib/notion-links';
import styles from '../../styles/post.module.css';

function renderChildBlocks(children = [], options = {}) {
  const grouped = [];
  children.forEach((child) => {
    if (child.type === 'bulleted_list_item' || child.type === 'numbered_list_item') {
      const listType = child.type === 'numbered_list_item' ? 'numbered_list' : 'bulleted_list';
      const prev = grouped[grouped.length - 1];
      if (prev?.type === listType) {
        prev[listType].children.push(child);
      } else {
        grouped.push({
          id: `nested-${child.id}`,
          type: listType,
          [listType]: { children: [child] },
        });
      }
    } else {
      grouped.push(child);
    }
  });

  return grouped.map((child) => (
    // eslint-disable-next-line no-use-before-define
    <Fragment key={child.id}>{renderBlock(child, options)}</Fragment>
  ));
}

export function renderBlock(block, options = {}) {
  const { type, id } = block;
  const value = block[type];
  const { pageSlugMap, title } = options;

  switch (type) {
    case 'paragraph':
      return (
        <>
          <p>
            <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
          </p>
          {block.children?.length > 0 && (
            <div className={styles.nested}>
              {block.children.map((child) => (
                <Fragment key={child.id}>{renderBlock(child, options)}</Fragment>
              ))}
            </div>
          )}
        </>
      );
    // The post title is the page's only <h1>, so body headings start at <h2>.
    case 'heading_1':
      return (
        <h2 id={getHeadingId(id)}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
        </h2>
      );
    case 'heading_2':
      return (
        <h3 id={getHeadingId(id)}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
        </h3>
      );
    case 'heading_3':
      return (
        <h4 id={getHeadingId(id)}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
        </h4>
      );
    case 'heading_4':
      return (
        <h5 id={getHeadingId(id)}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
        </h5>
      );
    case 'callout':
      return (
        <aside className={styles.callout}>
          {value.icon?.emoji && (
            <span className={styles.calloutIcon}>{value.icon.emoji}</span>
          )}
          <div className={styles.calloutBody}>
            <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
            {block.children?.map((child) => (
              <Fragment key={child.id}>{renderBlock(child, options)}</Fragment>
            ))}
          </div>
        </aside>
      );
    case 'synced_block':
      // A synced block is just a container — render whatever it mirrors.
      return block.children?.map((child) => (
        <Fragment key={child.id}>{renderBlock(child, options)}</Fragment>
      )) ?? null;
    case 'bulleted_list': {
      return <ul>{value.children.map((child) => renderBlock(child, options))}</ul>;
    }
    case 'numbered_list': {
      return <ol>{value.children.map((child) => renderBlock(child, options))}</ol>;
    }
    case 'bulleted_list_item':
    case 'numbered_list_item':
      return (
        <li key={block.id}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
          {block.children?.length > 0 && renderChildBlocks(block.children, options)}
          {/* eslint-disable-next-line no-use-before-define */}
          {!!value.children && renderNestedList(block, options)}
        </li>
      );
    case 'to_do':
      return (
        <div className={styles.todoItem}>
          <label htmlFor={id}>
            <input
              type="checkbox"
              id={id}
              defaultChecked={value.checked}
              disabled
              className={styles.todoCheckbox}
            />
            {' '}
            <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
          </label>
        </div>
      );
    case 'toggle':
      return (
        <details>
          <summary>
            <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
          </summary>
          {block.children?.map((child) => (
            <Fragment key={child.id}>{renderBlock(child, options)}</Fragment>
          ))}
        </details>
      );
    case 'child_page':
      return (
        <div className={styles.childPage}>
          <strong>{value?.title}</strong>
          {block.children?.map((child) => renderBlock(child, options))}
        </div>
      );
    case 'image': {
      // Notion-hosted files use signed URLs that expire, so go through the
      // proxy route which resolves a fresh URL on each request.
      const src = value.type === 'external'
        ? value.external.url
        : `/api/notion-asset?blockId=${id}`;
      const caption = value.caption?.map((t) => t.plain_text).join('') ?? '';
      return (
        <figure>
          <img src={src} alt={caption || title || ''} loading="lazy" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }
    case 'divider':
      return <hr key={id} />;
    case 'quote':
      return (
        <blockquote key={id}>
          <Text title={value.rich_text} pageSlugMap={pageSlugMap} />
        </blockquote>
      );
    case 'code':
      return (
        <CodeBlock
          key={id}
          code={value.rich_text?.map((t) => t.plain_text).join('') ?? ''}
          language={value.language}
        />
      );
    case 'file': {
      const rawFileUrl = value.type === 'external' ? value.external.url : value.file.url;
      // Same expiry problem as images — resolve Notion-hosted files at request time.
      const srcFile = value.type === 'external'
        ? rawFileUrl
        : `/api/notion-asset?blockId=${id}`;
      const splitSourceArray = rawFileUrl.split('/');
      const lastElementInArray = splitSourceArray[splitSourceArray.length - 1];
      const captionFile = value.caption ? value.caption[0]?.plain_text : '';
      return (
        <figure>
          <div className={styles.file}>
            📎
            {' '}
            <Link href={srcFile} passHref>
              {decodeURIComponent(lastElementInArray.split('?')[0])}
            </Link>
          </div>
          {captionFile && <figcaption>{captionFile}</figcaption>}
        </figure>
      );
    }
    case 'bookmark': {
      const href = resolveNotionHref(value.url, pageSlugMap);
      const isInternal = typeof href === 'string' && href.startsWith('/');
      if (isInternal) {
        return (
          <Link href={href} className={styles.bookmark}>
            {href}
          </Link>
        );
      }
      return (
        <a href={href} target="_blank" rel="noreferrer noopener" className={styles.bookmark}>
          {href}
        </a>
      );
    }
    case 'table': {
      return (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <tbody>
              {block.children?.map((child, index) => {
                const RowElement = value.has_column_header && index === 0 ? 'th' : 'td';
                return (
                  <tr key={child.id}>
                    {child.table_row?.cells?.map((cell, i) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <RowElement key={`${cell.plain_text}-${i}`}>
                        <Text title={cell} pageSlugMap={pageSlugMap} />
                      </RowElement>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }
    case 'column_list': {
      return (
        <div className={styles.row}>
          {block.children.map((childBlock) => renderBlock(childBlock, options))}
        </div>
      );
    }
    case 'column': {
      return <div>{block.children.map((child) => renderBlock(child, options))}</div>;
    }
    default:
      // Some Notion blocks (e.g. `alias`) carry no content through the public
      // API, so there is nothing to render. Surface it while developing only —
      // readers shouldn't see an error string mid-article.
      if (process.env.NODE_ENV === 'development') {
        return `❌ Unsupported block (${
          type === 'unsupported' ? `unsupported by Notion API: ${value?.block_type ?? 'unknown'}` : type
        })`;
      }
      return null;
  }
}

export function renderNestedList(blocks, options = {}) {
  const { type } = blocks;
  const value = blocks[type];
  if (!value) return null;

  const isNumberedList = value.children[0].type === 'numbered_list_item';

  if (isNumberedList) {
    return <ol>{value.children.map((block) => renderBlock(block, options))}</ol>;
  }
  return <ul>{value.children.map((block) => renderBlock(block, options))}</ul>;
}
