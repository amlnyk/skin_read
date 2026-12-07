import { QUESTION_IDS, emergencyFlagSchema } from '@/schemas';
import type { ContentBundle, SkinProfile, TestAnswers } from '@/types';
import { evaluateSafety } from '../safety';
import { answersFromProfile } from './answersFromProfile';
import { analyzeFields } from './buildProfile';
import type { ProfileAnalysis, ProfileFields } from './types';

/**
 * The analysis of a profile that is already saved (the routine needs the mode and the
 * restrictions). The profile is the source of truth: its fields go to the rules as they are
 * (the type and the states are derived from several answers, so they cannot be rebuilt
 * from a profile).
 *
 * The profile cannot keep an emergency sign (it is not a profile field), so an emergency flag
 * of the last test is carried over from the saved answers: the routine screen must not look
 * calmer than the result screen did.
 */
export function analyzeSavedProfile(
  profile: SkinProfile,
  testAnswers: TestAnswers,
  content: ContentBundle,
): ProfileAnalysis {
  const answers = answersFromProfile(profile);

  const saved = testAnswers[QUESTION_IDS.safetyFlags];
  const emergency = Array.isArray(saved)
    ? emergencyFlagSchema.options.filter((flag) => saved.includes(flag))
    : [];
  if (emergency.length > 0) {
    const current = answers[QUESTION_IDS.safetyFlags];
    answers[QUESTION_IDS.safetyFlags] = [...(Array.isArray(current) ? current : []), ...emergency];
  }

  const fields: ProfileFields = {
    baseType: profile.baseType,
    conditions: profile.conditions,
    goals: profile.goals,
    reactions: profile.reactions,
    avoid: profile.avoid,
    sex: profile.sex,
    ageBand: profile.ageBand,
    cycle: profile.cycle,
    safetyFlags: profile.safetyFlags,
    careHabits: profile.careHabits,
    ...(profile.goalOtherText === undefined ? {} : { goalOtherText: profile.goalOtherText }),
    ...(profile.reactionOtherText === undefined
      ? {}
      : { reactionOtherText: profile.reactionOtherText }),
  };
  return analyzeFields(fields, evaluateSafety(answers), content);
}
