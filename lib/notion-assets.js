import { normalizeNotionId } from './notion-links';
import { notionRequest } from './notion';

// Signed URLs last ~1 hour; reuse one for a bit less than that.
const SIGNED_URL_TTL_MS = 50 * 60 * 1000;
// How long one asset request may wait for its siblings to be looked up.
const SIBLING_WAIT_MS = 3000;

// Per-instance memos: block id → signed URL, parent id → running/finished lookup.
const urlCache = new Map();
const siblingLookups = new Map();

function extractUrl(block) {
  const value = block?.[block?.type];
  if (!value) return null;
  return value.type === 'external' ? value.external?.url : value.file?.url;
}

function remember(block) {
  const url = extractUrl(block);
  if (url) {
    urlCache.set(normalizeNotionId(block.id), { url, expires: Date.now() + SIGNED_URL_TTL_MS });
  }
  return url;
}

async function listSiblings(parentId) {
  let cursor;
  do {
    const startCursor = cursor;
    // eslint-disable-next-line no-await-in-loop
    const res = await notionRequest((n) => n.blocks.children.list({
      block_id: parentId,
      page_size: 100,
      start_cursor: startCursor,
    }));
    res.results.forEach(remember);
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);
}

// One children.list call returns signed URLs for up to 100 blocks, so after the
// first image of a post the rest need no Notion call of their own. Without this
// a crawl of an image-heavy post spends one call per image and gets rate limited.
function rememberSiblings(parentId) {
  const running = siblingLookups.get(parentId);
  if (running && running.expires > Date.now()) return running.promise;
  const promise = listSiblings(parentId).catch(() => {
    // Best effort: the requested asset itself is already resolved.
    siblingLookups.delete(parentId);
  });
  siblingLookups.set(parentId, { promise, expires: Date.now() + SIGNED_URL_TTL_MS });
  return promise;
}

export default async function resolveAssetUrl(blockId) {
  const hit = urlCache.get(normalizeNotionId(blockId));
  if (hit && hit.expires > Date.now()) return hit.url;

  const block = await notionRequest((n) => n.blocks.retrieve({ block_id: blockId }));
  const url = remember(block);

  const parentId = block?.parent?.page_id ?? block?.parent?.block_id;
  if (url && parentId) {
    // Awaited because a serverless function may be frozen once it has responded.
    let timer;
    await Promise.race([
      rememberSiblings(parentId),
      new Promise((resolve) => { timer = setTimeout(resolve, SIBLING_WAIT_MS); }),
    ]);
    clearTimeout(timer);
  }
  return url;
}
