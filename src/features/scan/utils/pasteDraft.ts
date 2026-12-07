// The composition the person has typed but not checked yet. It lives while the app is open, so
// switching a tab or going back does not lose it; a reload clears it (nothing is written to disk).
let draft = '';

export const getPasteDraft = (): string => draft;
export const setPasteDraft = (text: string): void => {
  draft = text;
};
export const clearPasteDraft = (): void => {
  draft = '';
};
