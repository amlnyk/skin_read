import { QUESTION_IDS } from '@/schemas';
import type { SkinProfile, TestAnswers } from '@/types';
import { otherTextKey } from '../test';

/**
 * The reverse of extractProfileFields: the answers that would give this profile.
 * The profile is the source of truth. The type and the states are derived from the behaviour
 * answers, so those answers are not here: the screen takes them from the saved test draft.
 * Empty values are left out, exactly like skipped questions.
 */
export function answersFromProfile(profile: SkinProfile): TestAnswers {
  const answers: TestAnswers = {};
  const set = (key: string, value: string | readonly string[] | null | undefined) => {
    if (value === null || value === undefined) return;
    if (typeof value !== 'string' && value.length === 0) return;
    answers[key] = typeof value === 'string' ? value : [...value];
  };

  // The type and the states are derived from several answers: they cannot be turned back.
  set(QUESTION_IDS.goals, profile.goals);
  set(otherTextKey(QUESTION_IDS.goals, 'other'), profile.goalOtherText);
  set(QUESTION_IDS.reactions, profile.reactions);
  set(otherTextKey(QUESTION_IDS.reactions, 'other'), profile.reactionOtherText);
  set(QUESTION_IDS.avoid, profile.avoid);
  set(QUESTION_IDS.sex, profile.sex);
  // The cycle question has one answer: the first phase means "noticed", otherwise the status.
  const cycleAnswer = profile.cycle.phases[0] ?? profile.cycle.status;
  if (cycleAnswer !== null && cycleAnswer !== 'noticed') set(QUESTION_IDS.cycle, cycleAnswer);
  set(QUESTION_IDS.cycleEffects, profile.cycle.effects);
  set(QUESTION_IDS.productsCount, profile.careHabits.productsCount);
  set(QUESTION_IDS.careTime, profile.careHabits.careTime);
  set(QUESTION_IDS.safetyFlags, profile.safetyFlags);
  set(QUESTION_IDS.ageBand, profile.ageBand);
  return answers;
}
