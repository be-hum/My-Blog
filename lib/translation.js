export const TRANSLATE_TARGETS = ['en', 'ko'];

const HANGUL = /\p{Script=Hangul}/u;
const ENGLISH_WORD = /[A-Za-z]{2,}/g;
// Shorter English runs are mostly names and terms (ROP, Dirty Pipe, Stack
// Frame), which Korean readers expect to see untranslated.
const MIN_ENGLISH_WORDS = 4;

export function hasKorean(text) {
  return HANGUL.test(text);
}

// Decides whether a piece of text has to change to read in the target language.
// Text already in that language is left exactly as it was written.
export function needsTranslation(text, target, isInlineCode = false) {
  if (target === 'en') return HANGUL.test(text);
  if (target === 'ko') {
    if (isInlineCode || HANGUL.test(text)) return false;
    return (text.match(ENGLISH_WORD) ?? []).length >= MIN_ENGLISH_WORDS;
  }
  return false;
}
