/* eslint-disable import/prefer-default-export */

// Only text in the other language is ever sent here (see lib/translation.js), so
// name the source. Auto-detection takes mostly English phrases such as "Binary
// Analysis Agent 제작기" for English and returns them unchanged.
const SOURCE_FOR_TARGET = new Map([['en', 'ko'], ['ko', 'en']]);
const MAX_ITEMS = 80;
const MAX_TOTAL_CHARS = 12000;
// The chosen language now applies to every page a reader opens, so the same
// sentences are asked for again and again. Reuse them instead of calling upstream.
const CACHE_SECONDS = 60 * 60 * 24 * 30;

async function translateChunk(text, target) {
  // The upstream drops surrounding spaces, which would glue the translation to
  // the link, bold or code text next to it.
  const [, before, core, after] = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${SOURCE_FOR_TARGET.get(target)}&tl=${target}&dt=t&q=${encodeURIComponent(core)}`;
  const res = await fetch(url, { next: { revalidate: CACHE_SECONDS } });
  if (!res.ok) {
    throw new Error(`Translate upstream error: ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.[0])) {
    throw new Error('Unexpected translation response');
  }
  const translated = data[0].map((part) => part?.[0] ?? '').join('').trim();
  return `${before}${translated}${after}`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { texts, target } = body ?? {};

    if (!SOURCE_FOR_TARGET.has(target) || !Array.isArray(texts)) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const sanitized = texts
      .slice(0, MAX_ITEMS)
      .map((item) => (typeof item === 'string' ? item : ''));

    const totalChars = sanitized.reduce((sum, s) => sum + s.length, 0);
    if (totalChars > MAX_TOTAL_CHARS) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }

    // One failed sentence comes back as null so the rest of the page still translates.
    const translations = await Promise.all(
      sanitized.map((text) => (
        text.trim() ? translateChunk(text, target).catch(() => null) : text
      )),
    );
    if (translations.length > 0 && translations.every((text) => text === null)) {
      throw new Error('Every translation failed');
    }

    return Response.json({ translations });
  } catch (error) {
    return Response.json({ error: 'Translation failed' }, { status: 502 });
  }
}
