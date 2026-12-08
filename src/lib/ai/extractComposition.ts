// Picks the composition out of everything read from a label: starts after the word that opens
// the list, joins the printed lines and stops where other label text begins. Nothing is corrected
// or added here: the person checks the text on the "Склад" screen.
const WORD = '(?:ingredients|ngredients|składniki|skladniki|inci)';
// The list itself starts with water on most labels; this survives a colon lost by the reader.
const BEFORE_WATER = new RegExp(`${WORD}[^:\\n]{0,20}?:?\\s*(?=(?:aqua|water)\\b)`, 'i');
const WITH_COLON = new RegExp(`${WORD}[^:\\n]{0,20}:`, 'gi');
const MIN_ITEMS = 3;
// What is printed after the list, in English and Polish ("o" for a lost accent).
const AFTER_LIST = new RegExp(
  '(?<!\\p{L})(?:made in|how to use|directions|warnings?|caution|distributed by|manufactured|' +
    'best before|www\\.|https?:|spos[oó]b (?:u[żz]ycia|stosowania)|przechowywa[ćc]|producent|' +
    'wyprodukowano|kraj pochodzenia|najlepiej zu[żz]y[ćc]|ostrze[żz]eni[ae])',
  'iu',
);

export function extractComposition(read: string): string | null {
  // the last one: "active ingredients:" in the advertising text comes before the full list
  const found = BEFORE_WATER.exec(read) ?? [...read.matchAll(WITH_COLON)].at(-1);
  let text = (found ? read.slice(found.index + found[0].length) : read)
    .replace(/-\n/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Without a found start, those words may stand before the list: cutting there would lose it.
  if (found) text = text.split(AFTER_LIST, 1).join('').trim();
  const items = text.split(/[,;]/).filter((part) => /\p{L}{3}/u.test(part));
  return found || items.length >= MIN_ITEMS ? text || null : null;
}
