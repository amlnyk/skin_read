import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { dateAfter } from '@/logic/journal';
import { APP_NOW, renderApp } from '@/test/helpers/appHarness';
import { PERSONAS } from '@/test/data/personas';
import type { JournalEntry, Routine } from '@/types';
import { localDate } from '../utils/today';

afterEach(cleanup);

const TODAY = localDate(APP_NOW);
const ago = (days: number) => dateAfter(APP_NOW, -days);

const step = (id: string, order: number, category: Routine['steps'][number]['category']) => ({
  id,
  order,
  category,
  status: 'to_choose' as const,
  frequency: 'daily' as const,
});

const ROUTINES: Routine[] = [
  {
    id: 'routine-am',
    slot: 'am',
    steps: [
      step('am-1', 0, 'cleanser'),
      step('am-2', 1, 'moisturizer'),
      step('am-3', 2, 'sunscreen'),
    ],
  },
  {
    id: 'routine-pm',
    slot: 'pm',
    steps: [step('pm-1', 0, 'cleanser'), step('pm-2', 1, 'moisturizer')],
  },
];

const entry = (id: string, date: string, patch: Partial<JournalEntry> = {}): JournalEntry => ({
  id,
  date,
  symptoms: {},
  newProductIds: [],
  note: '',
  ...patch,
});

const openToday = (extra: Parameters<typeof renderApp>[1] = {}) =>
  renderApp('/', { persona: PERSONAS.T4, routines: ROUTINES, now: APP_NOW, ...extra });

describe('«Сьогодні»', () => {
  it('shows the week, the routine of the time of day and its steps', async () => {
    openToday();
    expect(await screen.findByRole('navigation', { name: t('diary.week') })).toBeInTheDocument();
    expect(screen.getAllByRole('radio', { name: t('diary.morning') })[0]).toBeChecked();
    expect(screen.getByRole('checkbox', { name: t('category.sunscreen') })).not.toBeChecked();
  });

  it('saves a mark at once, without pressing save, and takes it back on a second tap', async () => {
    const { store } = openToday();
    const box = await screen.findByRole('checkbox', { name: t('category.cleanser') });
    fireEvent.click(box);
    expect(store.getState().routineLog).toEqual([
      { date: TODAY, slot: 'am', doneStepIds: ['am-1'] },
    ]);
    // the button only confirms what is already written down
    fireEvent.click(screen.getByRole('button', { name: t('diary.skinSave') }));
    expect(screen.getByRole('button', { name: t('diary.skinSaved') })).toBeInTheDocument();
    fireEvent.click(box);
    expect(store.getState().routineLog[0]?.doneStepIds).toEqual([]);
  });

  it('switches to the evening', async () => {
    openToday();
    fireEvent.click((await screen.findAllByRole('radio', { name: t('diary.evening') }))[0]!);
    expect(screen.queryByRole('checkbox', { name: t('category.sunscreen') })).toBeNull();
    // the skin card is closed until asked for, and folds back
    expect(screen.queryByRole('heading', { name: t('diary.skinTitle') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('diary.skinTap')) }));
    expect(screen.getByRole('heading', { name: t('diary.skinTitle') })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t('diary.skinCollapse') }));
    expect(screen.queryByRole('heading', { name: t('diary.skinTitle') })).toBeNull();
  });

  it('opens the step sheet with the frequency and the way to the scanner', async () => {
    const { store } = openToday();
    fireEvent.click(
      await screen.findByRole('button', {
        name: t('diary.openStep', { name: t('category.sunscreen') }),
      }),
    );
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByText(t('diary.noProduct'))).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: t('diary.scanProduct') })).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('radio', { name: t('frequency.as_needed') }));
    const am = store.getState().routine.find((routine) => routine.slot === 'am');
    expect(am?.steps.find((item) => item.id === 'am-3')?.frequency).toBe('as_needed');
  });

  it('saves the skin card at once and keeps the note short', async () => {
    const { store } = openToday();
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(t('diary.skinTitle')) }));
    fireEvent.click(screen.getByRole('radio', { name: t('journal.feelingOption.so_so') }));
    fireEvent.click(screen.getByRole('checkbox', { name: t('journal.symptom.redness') }));
    fireEvent.change(screen.getByLabelText(t('diary.note')), { target: { value: 'Щипало' } });
    const saved = store.getState().journal;
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ date: TODAY, feeling: 'so_so', note: 'Щипало' });
    expect(saved[0]?.symptoms.redness).toBeGreaterThan(0);
    expect(screen.getByLabelText(t('diary.note'))).toHaveAttribute('maxlength', '280');
  });

  it('never talks about missed days or streaks', async () => {
    openToday({ journal: [entry('old', ago(40), { feeling: 'bad' })] });
    await screen.findByRole('navigation', { name: t('diary.week') });
    expect(document.body.textContent ?? '').not.toMatch(/пропущ|серія|стрік|нагадуємо/i);
  });

  it('shows the cycle field only to a person for whom it is switched on', async () => {
    openToday();
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(t('diary.skinTitle')) }));
    expect(screen.queryByText(t('diary.cycle'))).toBeNull();
    cleanup();
    openToday({ settings: { cycleTrackingVisible: true } });
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(t('diary.skinTitle')) }));
    expect(screen.getByText(t('diary.cycle'))).toBeInTheDocument();
  });

  it('without a profile invites to the test', async () => {
    renderApp('/', { now: APP_NOW });
    expect(await screen.findByRole('button', { name: t('diary.startTest') })).toBeInTheDocument();
  });
});

describe('the calendar and a past day', () => {
  it('opens a past day from the calendar and shows its summary', async () => {
    const day = ago(2);
    const { router } = renderApp('/calendar', {
      persona: PERSONAS.T4,
      routines: ROUTINES,
      now: APP_NOW,
      journal: [entry('e1', day, { feeling: 'so_so', note: 'Після тоніка' })],
    });
    expect(await screen.findByText(t('diary.thisMonth'))).toBeInTheDocument();
    router.navigate(`/day/${day}`);
    expect(
      await screen.findByRole('heading', { name: t('diary.dayTitle.so_so') }),
    ).toBeInTheDocument();
    expect(screen.getByText('«Після тоніка»')).toBeInTheDocument();
    // read-only until «Змінити запис»
    expect(screen.queryByRole('checkbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('diary.editEntry') }));
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
  });

  it('does not open a day in the future', async () => {
    renderApp(`/day/${dateAfter(APP_NOW, 3)}`, {
      persona: PERSONAS.T4,
      routines: ROUTINES,
      now: APP_NOW,
    });
    expect(await screen.findByText(t('diary.futureDay'))).toBeInTheDocument();
  });

  it('the old address /journal leads to the calendar', async () => {
    const { router } = renderApp('/journal', {
      persona: PERSONAS.T4,
      routines: ROUTINES,
      now: APP_NOW,
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/calendar'));
  });
});
