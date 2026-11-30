/** "30.11" for a stored ISO date-time, in the person's calendar. */
export function shortDay(iso: string): string {
  const date = new Date(iso);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}`;
}
