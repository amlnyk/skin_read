// Picks the composition out of everything read from a label: starts after the word that opens
// the list and joins the printed lines. Nothing is corrected or added here: the person checks
// the text on the review screen.
const MARKER = /(ingredients|ngredients|składniki|skladniki|inci)[^:\n]{0,20}:/i;
const MIN_ITEMS = 3;

export function extractComposition(read: string): string | null {
  const found = MARKER.exec(read);
  const text = (found ? read.slice(found.index + found[0].length) : read)
    .replace(/-\n/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const items = text.split(/[,;]/).filter((part) => /\p{L}{3}/u.test(part));
  return found || items.length >= MIN_ITEMS ? text || null : null;
}
