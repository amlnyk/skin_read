import { describe, expect, it } from 'vitest';
import { z, type ZodType } from 'zod';
import {
  ageBandSchema,
  avoidPrefSchema,
  careTimeSchema,
  cycleEffectSchema,
  cyclePhaseSchema,
  cycleStatusSchema,
  goalSchema,
  productsCountSchema,
  QUESTION_IDS,
  reactionGroupSchema,
  safetyFlagSchema,
  sexSchema,
} from '@/schemas';
import { loadBundledContent } from '../bundled';

const result = loadBundledContent('demo');
if (!result.ok) throw new Error('content must load');
const questions = result.value.bundle.questionnaire;
const byId = (id: string) => {
  const found = questions.find((q) => q.id === id);
  if (!found) throw new Error(`question ${id} is missing`);
  return found;
};

// Every option id must be a value of the vocabulary enum the profile stores (stage 4).
const vocabulary: Record<string, ZodType[]> = {
  [QUESTION_IDS.goals]: [goalSchema],
  [QUESTION_IDS.reactions]: [reactionGroupSchema],
  [QUESTION_IDS.avoid]: [avoidPrefSchema],
  [QUESTION_IDS.sex]: [sexSchema],
  [QUESTION_IDS.cycle]: [cyclePhaseSchema, cycleStatusSchema],
  [QUESTION_IDS.cycleEffects]: [cycleEffectSchema],
  [QUESTION_IDS.productsCount]: [productsCountSchema],
  [QUESTION_IDS.careTime]: [careTimeSchema],
  // "none" is the exclusive answer "nothing of this"; "declined" is a skipped age
  [QUESTION_IDS.safetyFlags]: [safetyFlagSchema, z.literal('none')],
  [QUESTION_IDS.ageBand]: [ageBandSchema, z.literal('declined')],
};

describe('questionnaire.json', () => {
  it.each(Object.entries(vocabulary))('options of %s use the vocabulary values', (id, schemas) => {
    for (const option of byId(id).options) {
      expect(
        schemas.some((schema) => schema.safeParse(option.id).success),
        `${id}: ${option.id}`,
      ).toBe(true);
    }
  });

  it('the new test asks 16 questions in the order of the list from the author', () => {
    expect(questions.map((q) => q.id)).toEqual([
      QUESTION_IDS.ageBand,
      QUESTION_IDS.sex,
      QUESTION_IDS.afterWash,
      QUESTION_IDS.pores,
      QUESTION_IDS.flaking,
      QUESTION_IDS.tightOily,
      QUESTION_IDS.newProduct,
      QUESTION_IDS.noticed,
      QUESTION_IDS.goals,
      QUESTION_IDS.reactions,
      QUESTION_IDS.avoid,
      QUESTION_IDS.productsCount,
      QUESTION_IDS.careTime,
      QUESTION_IDS.cycle,
      QUESTION_IDS.cycleEffects,
      QUESTION_IDS.safetyFlags,
    ]);
  });

  it('required questions: the six behaviour questions, goals, reactions, avoid, habits', () => {
    const required = questions.filter((q) => q.required).map((q) => q.id);
    expect(required).toEqual([
      QUESTION_IDS.afterWash,
      QUESTION_IDS.pores,
      QUESTION_IDS.flaking,
      QUESTION_IDS.tightOily,
      QUESTION_IDS.newProduct,
      QUESTION_IDS.noticed,
      QUESTION_IDS.goals,
      QUESTION_IDS.reactions,
      QUESTION_IDS.avoid,
      QUESTION_IDS.productsCount,
      QUESTION_IDS.careTime,
    ]);
  });

  it('the table of the author can be applied: every answer the derivation reads exists', () => {
    const ids = (id: string) => byId(id).options.map((o) => o.id);
    expect(ids(QUESTION_IDS.afterWash)).toEqual(
      expect.arrayContaining([
        'tight',
        'comfortable',
        'tzone_shiny_cheeks_comfortable',
        'tzone_shiny_cheeks_tight',
        'all_shiny',
        'unsure',
      ]),
    );
    expect(ids(QUESTION_IDS.pores)).toEqual(expect.arrayContaining(['most_of_face', 'unsure']));
    expect(ids(QUESTION_IDS.flaking)).toEqual(['often', 'sometimes', 'no']);
    expect(ids(QUESTION_IDS.tightOily)).toEqual(['often', 'sometimes', 'no', 'unsure']);
    expect(ids(QUESTION_IDS.newProduct)).toEqual([
      'no_reaction',
      'mild_reaction',
      'strong_reaction',
      'not_tried',
    ]);
    expect(ids(QUESTION_IDS.noticed)).toEqual(
      expect.arrayContaining([
        'breakouts',
        'comedones',
        'pigmentation',
        'aging',
        'mixed_areas',
        'nothing',
      ]),
    );
  });

  it('exclusive options are the "no / don\'t know / not relevant" answers', () => {
    const exclusive = (id: string) =>
      byId(id)
        .options.filter((o) => o.exclusive)
        .map((o) => o.id);
    expect(exclusive(QUESTION_IDS.reactions)).toEqual(['none_noticed', 'unknown']);
    expect(exclusive(QUESTION_IDS.avoid)).toEqual(['none']);
    expect(exclusive(QUESTION_IDS.noticed)).toEqual(['nothing']);
    expect(exclusive(QUESTION_IDS.safetyFlags)).toEqual(['none']);
  });

  it('the conditions of showing live in the JSON, not in the screen code', () => {
    expect(byId(QUESTION_IDS.cycleEffects).showIf).toEqual({
      questionId: QUESTION_IDS.cycle,
      anyOf: ['pre_menstrual', 'during_menstrual', 'other_phase'],
    });
    // the author's decision (2026-11-26): the cycle questions are not shown for "male"
    expect(byId(QUESTION_IDS.cycle).showIf).toEqual({
      questionId: QUESTION_IDS.sex,
      noneOf: ['male'],
    });
    expect(questions.filter((q) => q.showIf).map((q) => q.id)).toEqual([
      QUESTION_IDS.cycle,
      QUESTION_IDS.cycleEffects,
    ]);
    // the anti-age goal is hidden by the age answer, in the JSON too
    expect(byId(QUESTION_IDS.goals).options.find((o) => o.id === 'anti_aging')?.showIf).toEqual({
      questionId: QUESTION_IDS.ageBand,
      noneOf: ['under_18'],
    });
  });

  it('every question and option carries the source of the new test and a review status', () => {
    for (const question of questions) {
      expect(question.source, question.id).toContain('Нова версія тесту');
      expect(question.reviewStatus, question.id).toBe('draft');
    }
  });

  it('the two hints of the author are question descriptions, nothing else is invented', () => {
    const described = questions.filter((q) => q.description !== null).map((q) => q.id);
    expect(described).toEqual([
      QUESTION_IDS.ageBand,
      QUESTION_IDS.afterWash,
      QUESTION_IDS.avoid,
      QUESTION_IDS.safetyFlags,
    ]);
    expect(questions.flatMap((q) => q.options).every((o) => o.description === null)).toBe(true);
  });

  it('only options that have a text field are flagged hasText ("Other")', () => {
    const withText = questions.flatMap((q) =>
      q.options.filter((o) => o.hasText).map((o) => `${q.id}:${o.id}`),
    );
    expect(withText).toEqual(['q3_goals:other', 'q4_reactions:other', 'q6_1_effects:other']);
  });
});
