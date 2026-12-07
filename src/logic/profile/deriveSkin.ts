import { QUESTION_IDS, conditionSchema, type BaseType, type Condition } from '@/schemas';
import type { TestAnswers } from '@/types';

// The test no longer asks "which type are you?". It asks how the skin behaves and the type and
// the states are derived here from the author's table ("Як рахується результат").
// Pure function: the same answers always give the same type and the same states.

export type DerivedSkin = {
  baseType: BaseType;
  conditions: Condition[];
  /** True when the type is "unsure" because the answers disagree (not just "don't know"). */
  typeConflict: boolean;
};

function chosen(answers: TestAnswers, questionId: string): readonly string[] {
  const answer = answers[questionId];
  if (Array.isArray(answer)) return answer;
  return typeof answer === 'string' && answer !== '' ? [answer] : [];
}

const first = (answers: TestAnswers, questionId: string): string | null =>
  chosen(answers, questionId)[0] ?? null;

const TIGHT = ['tight', 'tzone_shiny_cheeks_tight'];
const COMFORTABLE = ['comfortable', 'tzone_shiny_cheeks_comfortable'];
const TZONE = ['tzone_shiny_cheeks_comfortable', 'tzone_shiny_cheeks_tight'];

function deriveType(answers: TestAnswers): { baseType: BaseType; conflict: boolean } {
  const afterWash = first(answers, QUESTION_IDS.afterWash);
  const pores = first(answers, QUESTION_IDS.pores);
  const flaking = first(answers, QUESTION_IDS.flaking);

  // Missing answers or "don't know" in questions 3-4: the type is not defined, no conflict.
  if (afterWash === null || afterWash === 'unsure') return { baseType: 'unsure', conflict: false };
  if (pores === null || pores === 'unsure') return { baseType: 'unsure', conflict: false };

  const oily = afterWash === 'all_shiny' && pores === 'most_of_face';
  const flaky = flaking === 'often' || flaking === 'sometimes';
  const dry = TIGHT.includes(afterWash) || flaky;
  const normal = COMFORTABLE.includes(afterWash) && flaking === 'no';

  const matches = [oily, dry, normal].filter(Boolean).length;
  if (matches === 1) return { baseType: oily ? 'oily' : dry ? 'dry' : 'normal', conflict: false };
  // No rule fits, or two rules fit: the answers contradict each other.
  return { baseType: 'unsure', conflict: true };
}

function deriveConditions(answers: TestAnswers): Condition[] {
  const afterWash = first(answers, QUESTION_IDS.afterWash);
  const tightOily = first(answers, QUESTION_IDS.tightOily);
  const newProduct = first(answers, QUESTION_IDS.newProduct);
  const noticed = chosen(answers, QUESTION_IDS.noticed);
  const minor = first(answers, QUESTION_IDS.ageBand) === 'under_18';

  const found = new Set<Condition>();
  if (tightOily === 'often' || tightOily === 'sometimes') found.add('dehydrated');
  if (newProduct === 'mild_reaction' || newProduct === 'strong_reaction') found.add('sensitive');
  if (newProduct === 'strong_reaction') found.add('reactive');
  if ((afterWash !== null && TZONE.includes(afterWash)) || noticed.includes('mixed_areas')) {
    found.add('combination');
  }
  if (noticed.includes('breakouts') || noticed.includes('comedones')) found.add('breakouts');
  if (noticed.includes('pigmentation')) found.add('pigmentation');
  // No anti-age states for people under 18.
  if (noticed.includes('aging') && !minor) found.add('aging_signs');
  if (newProduct === 'no_reaction' && noticed.includes('nothing')) found.add('stable');

  return conditionSchema.options.filter((condition) => found.has(condition));
}

export function deriveSkin(answers: TestAnswers): DerivedSkin {
  const { baseType, conflict } = deriveType(answers);
  return { baseType, conditions: deriveConditions(answers), typeConflict: conflict };
}
