export function normalizePost(post) {
  const props = post?.properties ?? {};
  return {
    id: post.id,
    title: props.title?.title?.[0]?.plain_text ?? '(제목 없음)',
    slug: props.slug?.rich_text?.[0]?.plain_text ?? '',
    summary: props.summary?.rich_text?.[0]?.plain_text ?? '',
    tags: props.tags?.multi_select?.map((t) => t.name) ?? [],
    category: props.category?.select?.name ?? '',
    date: props.date?.date?.start ?? post.created_time ?? '',
    createdTime: post.created_time ?? '',
    series: props.series?.select?.name ?? props.series?.rich_text?.[0]?.plain_text ?? null,
    seriesOrder: props.seriesOrder?.number ?? null,
  };
}

export function comparePostsDesc(a, b) {
  return String(b.date).localeCompare(String(a.date))
    || String(b.createdTime).localeCompare(String(a.createdTime));
}

export function comparePostsAsc(a, b) {
  return String(a.date).localeCompare(String(b.date))
    || String(a.createdTime).localeCompare(String(b.createdTime));
}

export function formatPostDate(dateString) {
  if (!dateString) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date(dateString));
}

function collectBlockChars(blocks = []) {
  let prose = 0;
  let code = 0;
  blocks.forEach((block) => {
    const val = block?.[block.type];
    const textLen = (val?.rich_text ?? [])
      .map((t) => t.plain_text ?? '')
      .join('')
      .replace(/\s+/g, '').length;
    if (block.type === 'code') {
      code += textLen;
    } else {
      prose += textLen;
    }
    if (block.children?.length) {
      const childCounts = collectBlockChars(block.children);
      prose += childCounts.prose;
      code += childCounts.code;
    }
  });
  return { prose, code };
}

export function estimateReadingMinutes(blocks = []) {
  const { prose, code } = collectBlockChars(blocks);
  const minutes = Math.round(prose / 450 + code / 250);
  return Math.max(1, minutes);
}
