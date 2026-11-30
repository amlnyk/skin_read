import { useMemo } from 'react';
import { useServices } from '@/lib/services';
import {
  dateAfter,
  DEFAULT_JOURNAL_CONFIG,
  isSuggestionSnoozed,
  journalFieldVisibility,
  suggestProfileUpdate,
  utcDate,
} from '@/logic/journal';
import { analyzeSavedProfile, answersFromProfile } from '@/logic/profile';
import { markStep, ROUTINE_IDS, setStepFrequency } from '@/logic/routine';
import { QUESTION_IDS, SAFETY_MESSAGE_IDS } from '@/schemas';
import { useAppStore, useAppStoreApi } from '@/store';
import type { Frequency, JournalEntry, Routine, Slot } from '@/types';
import { localDate } from '../utils/today';

export type EntryPatch = Partial<
  Pick<JournalEntry, 'feeling' | 'symptoms' | 'note' | 'cyclePeriod' | 'shavingIrritation'>
>;

/**
 * Everything the diary screens read and change. Marks and the skin entry are saved at once
 * (autosave): there is no "Save" button any more. Nothing new is calculated here.
 */
export function useDiary() {
  const { content, clock, ids } = useServices();
  const store = useAppStoreApi();
  const profile = useAppStore((state) => state.profile);
  const routines = useAppStore((state) => state.routine);
  const logs = useAppStore((state) => state.routineLog);
  const products = useAppStore((state) => state.products);
  const journal = useAppStore((state) => state.journal);
  const settings = useAppStore((state) => state.settings);
  const testAnswers = useAppStore((state) => state.testDraft.answers);
  const bundle = content.bundle;
  const now = clock.now();

  const analysis = useMemo(
    () => (profile ? analyzeSavedProfile(profile, testAnswers, bundle, now) : null),
    [profile, testAnswers, bundle, now],
  );

  // The steps in their order; the two routines always come as morning, evening.
  const sorted: Routine[] = useMemo(
    () =>
      (['am', 'pm'] as const).flatMap((slot) => {
        const routine = routines.find((item) => item.id === ROUTINE_IDS[slot]);
        return routine
          ? [{ ...routine, steps: [...routine.steps].sort((a, b) => a.order - b.order) }]
          : [];
      }),
    [routines],
  );

  const snoozed = isSuggestionSnoozed(settings.profileSuggestionSnoozedUntil, utcDate(now));
  const suggestion = snoozed ? null : suggestProfileUpdate(journal, profile, now);

  const entryOf = (date: string) => journal.find((entry) => entry.date === date) ?? null;

  /** Marks or unmarks a step of a day: saved at once. */
  const toggleStep = (date: string, slot: Slot, stepId: string, done: boolean) => {
    const entry = markStep(store.getState().routineLog, date, slot, stepId, done);
    store.getState().actions.routineLog.upsert(entry);
  };

  /** Changes the skin entry of a day; the entry is created with the first change. */
  const saveEntry = (date: string, patch: EntryPatch) => {
    const { actions, journal: current } = store.getState();
    const existing = current.find((entry) => entry.date === date);
    if (existing) {
      actions.journal.update(existing.id, patch);
      return;
    }
    actions.journal.add({
      id: `journal-${ids.next()}`,
      date,
      symptoms: {},
      newProductIds: [],
      note: '',
      ...patch,
    });
  };

  const setFrequency = (slot: Slot, stepId: string, frequency: Frequency) => {
    const routine = store.getState().routine.find((item) => item.id === ROUTINE_IDS[slot]);
    if (!routine) return;
    store.getState().actions.routine.update(routine.id, {
      steps: setStepFrequency(routine, stepId, frequency).steps,
    });
  };

  /** "Not now": the question about the profile hides for a few days. */
  const snoozeSuggestion = () =>
    store.getState().actions.settings.update({
      profileSuggestionSnoozedUntil: dateAfter(now, DEFAULT_JOURNAL_CONFIG.snoozeDays),
    });

  /**
   * "Update the profile": the question about the skin state is asked again with the noticed
   * states already ticked. The profile changes only after the user confirms the result.
   * Returns the test address to open.
   */
  const startProfileUpdate = (): string | null => {
    if (!profile || !suggestion) return null;
    const answers = answersFromProfile(profile);
    // "Stable" would contradict a state that keeps coming back, so it is not ticked again.
    answers[QUESTION_IDS.conditions] = [
      ...profile.conditions.filter((condition) => condition !== 'stable'),
      ...suggestion.conditions,
    ];
    const stamp = new Date(now).toISOString();
    store.getState().actions.testDraft.set({
      answers,
      currentQuestionId: QUESTION_IDS.conditions,
      startedAt: stamp,
      updatedAt: stamp,
    });
    return `/test?only=${QUESTION_IDS.conditions}`;
  };

  return {
    profile,
    analysis,
    routines: sorted,
    logs,
    products,
    bundle,
    now,
    today: localDate(now),
    localHour: new Date(now).getHours(),
    visibility: journalFieldVisibility(profile, settings),
    suggestion,
    seeDoctorText:
      bundle.safetyMessages.find((item) => item.id === SAFETY_MESSAGE_IDS.seeDoctor)?.text ?? null,
    entryOf,
    toggleStep,
    saveEntry,
    setFrequency,
    snoozeSuggestion,
    startProfileUpdate,
  };
}
