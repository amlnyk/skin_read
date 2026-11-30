import type { Routine, RoutineLog, Slot } from '@/types';
import { DIARY_EVENING_FROM_HOUR } from '../config';
import { dayStartMs, utcDate, DAY_MS } from './dates';
import { monthOf, type YearMonth } from './calendar';

// The diary «Сьогодні»: which routine opens first and how complete a day is. Pure: the hour and
// the days come in as arguments, the clock never appears here.

export type DayStatus = 'full' | 'partial' | 'none';

/** The routine the diary opens on: the morning before `eveningFromHour`, the evening after. */
export function pickSlot(localHour: number, eveningFromHour = DIARY_EVENING_FROM_HOUR): Slot {
  return localHour < eveningFromHour ? 'am' : 'pm';
}

/**
 * How much of the care of a day is marked: "full" when every step of both routines is done,
 * "partial" when some are, "none" otherwise. Only steps that are in the routines now count, so a
 * removed step never makes a day look incomplete. It is a mark for one day, never a score.
 */
export function dayStatus(
  date: string,
  logs: readonly RoutineLog[],
  routines: readonly Routine[],
): DayStatus {
  let total = 0;
  let done = 0;
  for (const routine of routines) {
    const ids = new Set(routine.steps.map((step) => step.id));
    total += ids.size;
    const log = logs.find((entry) => entry.date === date && entry.slot === routine.slot);
    done += log ? log.doneStepIds.filter((id) => ids.has(id)).length : 0;
  }
  if (done === 0) return 'none';
  return done >= total ? 'full' : 'partial';
}

/** Done and total steps of one slot of a day. */
export function slotProgress(
  date: string,
  slot: Slot,
  logs: readonly RoutineLog[],
  routines: readonly Routine[],
): { done: number; total: number } {
  const routine = routines.find((item) => item.slot === slot);
  if (!routine) return { done: 0, total: 0 };
  const ids = new Set(routine.steps.map((step) => step.id));
  const log = logs.find((entry) => entry.date === date && entry.slot === slot);
  return { done: log ? log.doneStepIds.filter((id) => ids.has(id)).length : 0, total: ids.size };
}

/** The `count` days that end with `today` (YYYY-MM-DD), oldest first. */
export function lastDays(today: string, count: number): string[] {
  const end = dayStartMs(today);
  return Array.from({ length: count }, (_, index) => utcDate(end - (count - 1 - index) * DAY_MS));
}

/** How many days of the month have at least one marked step. */
export function careDaysInMonth(
  month: YearMonth,
  logs: readonly RoutineLog[],
  routines: readonly Routine[],
): number {
  const dates = new Set(
    logs
      .map((entry) => entry.date)
      .filter((date) => {
        const value = monthOf(date);
        return value.year === month.year && value.month === month.month;
      }),
  );
  return [...dates].filter((date) => dayStatus(date, logs, routines) !== 'none').length;
}
