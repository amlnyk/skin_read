import { describe, expect, it } from 'vitest';
import type { TestAnswers } from '@/types';
import { deriveSkin } from '../deriveSkin';

// Synthetic answers only: the tests check ids and structure, not the wording of any content.

const answers = (extra: TestAnswers): TestAnswers => ({
  q_after_wash: 'comfortable',
  q_pores: 'barely_visible',
  q_flaking: 'no',
  q_tight_oily: 'no',
  q_new_product: 'not_tried',
  q_noticed: ['dull_uneven'],
  ...extra,
});

describe('deriveSkin: the type', () => {
  it.each<[TestAnswers, string]>([
    [{ q_after_wash: 'all_shiny', q_pores: 'most_of_face' }, 'oily'],
    [{ q_after_wash: 'tight' }, 'dry'],
    [{ q_after_wash: 'tzone_shiny_cheeks_tight' }, 'dry'],
    [{ q_flaking: 'often' }, 'dry'],
    [{ q_flaking: 'sometimes' }, 'dry'],
    [{ q_after_wash: 'comfortable' }, 'normal'],
    [{ q_after_wash: 'tzone_shiny_cheeks_comfortable' }, 'normal'],
  ])('%j gives %s', (extra, expected) => {
    const result = deriveSkin(answers(extra));
    expect(result.baseType).toBe(expected);
    expect(result.typeConflict).toBe(false);
  });

  it('"I do not know" about the shine or the pores is "unsure" without a conflict', () => {
    expect(deriveSkin(answers({ q_after_wash: 'unsure' }))).toMatchObject({
      baseType: 'unsure',
      typeConflict: false,
    });
    expect(deriveSkin(answers({ q_pores: 'unsure' }))).toMatchObject({
      baseType: 'unsure',
      typeConflict: false,
    });
  });

  it('missing answers give "unsure" without a conflict', () => {
    expect(deriveSkin({})).toEqual({ baseType: 'unsure', conditions: [], typeConflict: false });
  });

  it('answers that contradict each other give "unsure" with a conflict', () => {
    // shiny all over, but flaking often: oily and dry at once
    expect(
      deriveSkin(
        answers({ q_after_wash: 'all_shiny', q_pores: 'most_of_face', q_flaking: 'often' }),
      ),
    ).toMatchObject({ baseType: 'unsure', typeConflict: true });
    // shiny all over, but pores not visible: no rule fits
    expect(deriveSkin(answers({ q_after_wash: 'all_shiny' }))).toMatchObject({
      baseType: 'unsure',
      typeConflict: true,
    });
  });
});

describe('deriveSkin: the states', () => {
  it.each<[TestAnswers, string[]]>([
    [{ q_tight_oily: 'often' }, ['dehydrated']],
    [{ q_tight_oily: 'sometimes' }, ['dehydrated']],
    [{ q_new_product: 'mild_reaction' }, ['sensitive']],
    [{ q_new_product: 'strong_reaction' }, ['sensitive', 'reactive']],
    [{ q_after_wash: 'tzone_shiny_cheeks_comfortable' }, ['combination']],
    [{ q_noticed: ['mixed_areas'] }, ['combination']],
    [{ q_noticed: ['breakouts'] }, ['breakouts']],
    [{ q_noticed: ['comedones'] }, ['breakouts']],
    [{ q_noticed: ['pigmentation'] }, ['pigmentation']],
    [{ q_noticed: ['aging'] }, ['aging_signs']],
    [{ q_new_product: 'no_reaction', q_noticed: ['nothing'] }, ['stable']],
  ])('%j gives %j', (extra, expected) => {
    expect(deriveSkin(answers(extra)).conditions).toEqual(expected);
  });

  it('"not tried new products" or an unnoticed tone never gives "stable"', () => {
    expect(deriveSkin(answers({ q_noticed: ['nothing'] })).conditions).toEqual([]);
    expect(deriveSkin(answers({ q_new_product: 'no_reaction' })).conditions).toEqual([]);
  });

  it('no anti-age state under 18', () => {
    expect(
      deriveSkin(answers({ q_noticed: ['aging'], q10_age_band: 'under_18' })).conditions,
    ).toEqual([]);
  });

  it('lists the states in the order of the dictionary whatever the order of the answers', () => {
    const a = deriveSkin(answers({ q_noticed: ['pigmentation', 'breakouts'] }));
    const b = deriveSkin(answers({ q_noticed: ['breakouts', 'pigmentation'] }));
    expect(a.conditions).toEqual(['breakouts', 'pigmentation']);
    expect(b.conditions).toEqual(a.conditions);
  });
});
