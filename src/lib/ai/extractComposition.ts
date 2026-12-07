// Picks the composition out of everything read from a label: starts after the word that opens
// the list and joins the printed lines. Nothing is corrected or added here: the person checks
// the text on the review screen.
const WORD = '(?:ingredients|ngredients|składniki|skladniki|inci)';
// The list itself starts with water on most labels; this survives a colon lost by the reader.
const BEFORE_WATER = new RegExp(`${WORD}[^:\\n]{0,20}?:?\\s*(?=(?:aqua|water)\\b)`, 'i');
const WITH_COLON = new RegExp(`${WORD}[^:\\n]{0,20}:`, 'gi');
const MIN_ITEMS = 3;

export function extractComposition(read: string): string | null {
  // the last one: "active ingredients:" in the advertising text comes before the full list
  const found = BEFORE_WATER.exec(read) ?? [...read.matchAll(WITH_COLON)].at(-1);
  const text = (found ? read.slice(found.index + found[0].length) : read)
    .replace(/-\n/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const items = text.split(/[,;]/).filter((part) => /\p{L}{3}/u.test(part));
  return found || items.length >= MIN_ITEMS ? text || null : null;
}
