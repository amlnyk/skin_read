const two = (value: number) => String(value).padStart(2, '0');

/** The calendar day of the user (their own time zone) as YYYY-MM-DD. */
export function localDate(nowMs: number): string {
  const date = new Date(nowMs);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** A YYYY-MM-DD day as a local Date at noon (so no time zone moves it to another day). */
export function dayAsDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12);
}

/** "пн, 30 листопада" */
export function longDay(isoDate: string): string {
  return dayAsDate(isoDate).toLocaleDateString('uk-UA', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  });
}

/** "пн" */
export function weekdayShort(isoDate: string): string {
  return dayAsDate(isoDate).toLocaleDateString('uk-UA', { weekday: 'short' });
}

/** "листопад" (the month name in the nominative). */
export function monthName(year: number, month: number): string {
  return new Date(year, month - 1, 1, 12).toLocaleDateString('uk-UA', { month: 'long' });
}

/** 1 день, 2 дні, 5 днів. */
export function pluralForm(count: number): 'one' | 'few' | 'many' {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'many';
  if (last === 1) return 'one';
  if (last >= 2 && last <= 4) return 'few';
  return 'many';
}
