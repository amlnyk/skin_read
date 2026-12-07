import {
  QUESTION_IDS,
  emergencyFlagSchema,
  safetyFlagSchema,
  type EmergencyFlag,
  type SafetyFlag,
} from '@/schemas';
import type { TestAnswers } from '@/types';

export type SafetyLevel = 'none' | 'see_doctor' | 'emergency';

export type SafetyResult = {
  level: SafetyLevel;
  /** The flags that caused the level (empty for "none"). */
  reasons: (SafetyFlag | EmergencyFlag)[];
  /** Flags that also leave a note in the profile (the doctor advice itself is the level). */
  medicalNotes: SafetyFlag[];
};

// Any answer in the safety question except "none of these" sends the user to a doctor
// (author's rule, 2026-12-02: advice to see a doctor, no actives).
const SEE_DOCTOR_FLAGS: readonly SafetyFlag[] = safetyFlagSchema.options;
// Flags that, besides the doctor advice, also leave a note in the profile.
const NOTE_FLAGS: readonly SafetyFlag[] = [
  'prescribed_derm_treatment',
  'pregnancy_or_planning',
  'other_limits',
];

function chosenSafetyIds(answers: TestAnswers): string[] {
  const answer = answers[QUESTION_IDS.safetyFlags];
  return Array.isArray(answer) ? answer : [];
}

/**
 * Looks at the safety block of the test.
 * Emergency flags can arrive in the same answer (when the questionnaire gets such options):
 * the function recognises them by id, so no code change is needed then.
 * The order of the results follows the enums, not the order of tapping: same answers, same result.
 */
export function evaluateSafety(answers: TestAnswers): SafetyResult {
  const chosen = new Set(chosenSafetyIds(answers));

  const emergency = emergencyFlagSchema.options.filter((flag) => chosen.has(flag));
  const medicalNotes = safetyFlagSchema.options.filter(
    (flag) => NOTE_FLAGS.includes(flag) && chosen.has(flag),
  );

  if (emergency.length > 0) return { level: 'emergency', reasons: emergency, medicalNotes };

  const seeDoctor = safetyFlagSchema.options.filter(
    (flag) => SEE_DOCTOR_FLAGS.includes(flag) && chosen.has(flag),
  );
  if (seeDoctor.length > 0) return { level: 'see_doctor', reasons: seeDoctor, medicalNotes };

  return { level: 'none', reasons: [], medicalNotes };
}
