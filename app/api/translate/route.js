/* eslint-disable import/prefer-default-export */

const ALLOWED_TARGETS = new Set(['en', 'ko']);
const MAX_ITEMS = 80;
const MAX_TOTAL_CHARS = 12000;

async function translateChunk(text, target) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Translate upstream error: ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.[0])) {
    throw new Error('Unexpected translation response');
  }
  return data[0].map((part) => part?.[0] ?? '').join('');
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { texts, target } = body ?? {};

    if (!ALLOWED_TARGETS.has(target) || !Array.isArray(texts)) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const sanitized = texts
      .slice(0, MAX_ITEMS)
      .map((item) => (typeof item === 'string' ? item : ''));

    const totalChars = sanitized.reduce((sum, s) => sum + s.length, 0);
    if (totalChars > MAX_TOTAL_CHARS) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }

    const translations = await Promise.all(
      sanitized.map((text) => (text.trim() ? translateChunk(text, target) : Promise.resolve(text))),
    );

    return Response.json({ translations });
  } catch (error) {
    return Response.json({ error: 'Translation failed' }, { status: 502 });
  }
}
