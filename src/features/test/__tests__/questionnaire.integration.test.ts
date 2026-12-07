import { describe, expect, it } from 'vitest';
import {
  applySelection,
  getVisibleOptions,
  getVisibleQuestions,
  pruneHiddenAnswers,
  validateAnswers,
} from '@/logic/test';
import { createRealContent } from '@/test/helpers/fakes';

// The expectations of the stage 3 task, checked on the real questionnaire.json
// (not on a copy), so a change in the JSON that breaks the rules is caught.
const questions = createRealContent('demo').bundle.questionnaire;
const question = (id: string) => {
  const found = questions.find((q) => q.id === id);
  if (!found) throw new Error(`no question ${id}`);
  return found;
};
const ids = (answers: Parameters<typeof getVisibleQuestions>[1]) =>
  getVisibleQuestions(questions, answers).map((q) => q.id);

describe('visibility rules of the real questionnaire', () => {
  it('6.1 "Not relevant": no effects. "Yes, before menstruation": effects follow 6.1', () => {
    expect(ids({ q6_1_cycle: 'not_relevant' })).not.toContain('q6_1_effects');
    const withEffects = ids({ q6_1_cycle: 'pre_menstrual' });
    expect(withEffects).toContain('q6_1_effects');
    expect(withEffects.indexOf('q6_1_effects')).toBe(withEffects.indexOf('q6_1_cycle') + 1);
  });

  it('6.1 is hidden for "male" and shown for the other answers and a skipped sex', () => {
    for (const sex of ['female', 'other_or_undisclosed']) {
      expect(ids({ q6_sex: sex })).toContain('q6_1_cycle');
    }
    expect(ids({})).toContain('q6_1_cycle');
    expect(ids({ q6_sex: 'male' })).not.toContain('q6_1_cycle');
    expect(ids({ q6_sex: 'male', q6_1_cycle: 'pre_menstrual' })).not.toContain('q6_1_effects');
  });

  it('pregnancy stays in the safety question for everyone', () => {
    const safety = question('q9_safety_flags');
    expect(safety.options.map((o) => o.id)).toContain('pregnancy_or_planning');
    expect(ids({ q6_sex: 'male' })).toContain('q9_safety_flags');
  });

  it('the anti-age goal option is hidden under 18, and an answer already given is dropped', () => {
    const goals = question('q3_goals');
    const answers = { q10_age_band: 'under_18', q3_goals: ['anti_aging', 'hydrate'] };
    expect(getVisibleOptions(goals, answers).map((o) => o.id)).not.toContain('anti_aging');
    expect(pruneHiddenAnswers(questions, answers)).toEqual({
      q10_age_band: 'under_18',
      q3_goals: ['hydrate'],
    });
    expect(getVisibleOptions(goals, { q10_age_band: '18_24' }).map((o) => o.id)).toContain(
      'anti_aging',
    );
  });

  it('only the cycle questions depend on another question', () => {
    expect(questions.filter((q) => q.showIf).map((q) => q.id)).toEqual([
      'q6_1_cycle',
      'q6_1_effects',
    ]);
  });
});

describe('selection rules of the real questionnaire', () => {
  it('question 4: Retinoids, then "No" leaves only "No"; then Acids removes "No"', () => {
    const q4 = question('q4_reactions');
    const afterRetinoids = applySelection(q4, undefined, 'retinoids');
    const afterNo = applySelection(q4, afterRetinoids, 'none_noticed');
    expect(afterNo).toEqual(['none_noticed']);
    expect(applySelection(q4, afterNo, 'acids')).toEqual(['acids']);
  });

  it('question 5: "Don\'t avoid anything" is exclusive too', () => {
    const q5 = question('q5_avoid');
    expect(applySelection(q5, ['silicones', 'parabens'], 'none')).toEqual(['none']);
    expect(applySelection(q5, ['none'], 'alcohol')).toEqual(['alcohol']);
  });

  it('the cycle question has one answer: a new tap replaces the old one', () => {
    const q = question('q6_1_cycle');
    expect(applySelection(q, 'pre_menstrual', 'during_menstrual')).toBe('during_menstrual');
    expect(applySelection(q, 'pre_menstrual', 'declined')).toBe('declined');
  });

  it('the "nothing of this" answers are exclusive in the state and safety questions', () => {
    expect(applySelection(question('q_noticed'), ['breakouts', 'aging'], 'nothing')).toEqual([
      'nothing',
    ]);
    expect(applySelection(question('q_noticed'), ['nothing'], 'breakouts')).toEqual(['breakouts']);
    expect(applySelection(question('q9_safety_flags'), ['other_limits'], 'none')).toEqual(['none']);
  });

  it('dropping the cycle answer to "Not relevant" removes the effects answers to "Not relevant" removes the effects answers', () => {
    const answers = { q6_1_cycle: 'not_relevant', q6_1_effects: ['oilier'] };
    expect(pruneHiddenAnswers(questions, answers)).toEqual({ q6_1_cycle: 'not_relevant' });
  });
});

describe('validation of the real questionnaire', () => {
  const required = {
    q_after_wash: 'comfortable',
    q_pores: 'barely_visible',
    q_flaking: 'no',
    q_tight_oily: 'no',
    q_new_product: 'not_tried',
    q_noticed: ['dull_uneven'],
    q3_goals: ['maintain_healthy'],
    q4_reactions: ['none_noticed'],
    q5_avoid: ['none'],
    q7_products_count: '1_2',
    q8_care_time: 'morning_evening',
  };

  it('skipping age, sex, the cycle questions and the whole safety block gives no errors', () => {
    const result = validateAnswers(questions, required);
    expect(result.valid).toBe(true);
    expect(result.missingRequired).toEqual([]);
    expect(result.invalid).toEqual([]);
  });

  it('every required question is reported when nothing is answered', () => {
    expect(validateAnswers(questions, {}).missingRequired).toEqual([
      'q_after_wash',
      'q_pores',
      'q_flaking',
      'q_tight_oily',
      'q_new_product',
      'q_noticed',
      'q3_goals',
      'q4_reactions',
      'q5_avoid',
      'q7_products_count',
      'q8_care_time',
    ]);
  });
});
