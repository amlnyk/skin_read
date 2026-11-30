import { describe, expect, it } from 'vitest';
import type { Routine, RoutineLog } from '@/types';
import { careDaysInMonth, dayStatus, lastDays, pickSlot, slotProgress } from '../diary';

const step = (id: string, order: number) =>
  ({ id, order, category: 'cleanser', status: 'to_choose', frequency: 'daily' }) as const;

const routines: Routine[] = [
  { id: 'routine-am', slot: 'am', steps: [step('a1', 0), step('a2', 1)] },
  { id: 'routine-pm', slot: 'pm', steps: [step('p1', 0)] },
];

const log = (date: string, slot: 'am' | 'pm', doneStepIds: string[]): RoutineLog => ({
  date,
  slot,
  doneStepIds,
});

describe('pickSlot', () => {
  it('opens the morning before the boundary and the evening from it', () => {
    expect(pickSlot(7)).toBe('am');
    expect(pickSlot(14)).toBe('am');
    expect(pickSlot(15)).toBe('pm');
    expect(pickSlot(23)).toBe('pm');
  });

  it('takes the boundary as a parameter', () => {
    expect(pickSlot(12, 12)).toBe('pm');
    expect(pickSlot(11, 12)).toBe('am');
  });
});

describe('dayStatus', () => {
  it('is none without marks', () => {
    expect(dayStatus('2026-11-30', [], routines)).toBe('none');
  });

  it('is partial when some steps are done', () => {
    expect(dayStatus('2026-11-30', [log('2026-11-30', 'am', ['a1'])], routines)).toBe('partial');
  });

  it('is full when every step of both slots is done', () => {
    const logs = [log('2026-11-30', 'am', ['a1', 'a2']), log('2026-11-30', 'pm', ['p1'])];
    expect(dayStatus('2026-11-30', logs, routines)).toBe('full');
  });

  it('ignores steps that are no longer in the routine and other days', () => {
    const logs = [log('2026-11-30', 'am', ['gone']), log('2026-11-29', 'am', ['a1'])];
    expect(dayStatus('2026-11-30', logs, routines)).toBe('none');
  });
});

describe('slotProgress', () => {
  it('counts done and total steps of a slot', () => {
    const logs = [log('2026-11-30', 'am', ['a2', 'gone'])];
    expect(slotProgress('2026-11-30', 'am', logs, routines)).toEqual({ done: 1, total: 2 });
    expect(slotProgress('2026-11-30', 'pm', logs, routines)).toEqual({ done: 0, total: 1 });
  });
});

describe('lastDays', () => {
  it('returns the days that end with today, across a month boundary', () => {
    expect(lastDays('2026-12-02', 4)).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
  });
});

describe('careDaysInMonth', () => {
  it('counts the days of the month with at least one marked step', () => {
    const logs = [
      log('2026-11-01', 'am', ['a1']),
      log('2026-11-01', 'pm', ['p1']),
      log('2026-11-02', 'am', []),
      log('2026-11-03', 'pm', ['p1']),
      log('2026-12-01', 'am', ['a1']),
    ];
    expect(careDaysInMonth({ year: 2026, month: 11 }, logs, routines)).toBe(2);
  });
});
