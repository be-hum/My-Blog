const TOC_TYPES = new Set(['heading_1', 'heading_2', 'heading_3']);

export function getHeadingId(blockId) {
  return `h-${blockId}`;
}

export function extractHeadings(blocks = []) {
  const headings = [];
  const walk = (list) => {
    list.forEach((block) => {
      if (TOC_TYPES.has(block.type)) {
        const text = block[block.type]?.rich_text?.map((t) => t.plain_text).join('') ?? '';
        if (text.trim()) {
          headings.push({
            id: getHeadingId(block.id),
            level: Number(block.type.split('_')[1]),
            text,
          });
        }
      }
      if (block.children?.length) {
        walk(block.children);
      }
    });
  };
  walk(blocks);
  return headings;
}
