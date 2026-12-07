// Stable ids of the questionnaire questions (src/content/data/questionnaire.json).
// The ids do not say the order: the order is the order of the items in the JSON.
// The type and the states of the skin are not asked directly: they are derived from the
// answers afterWash ... noticed (see src/logic/profile/deriveSkin.ts).
export const QUESTION_IDS = {
  ageBand: 'q10_age_band',
  sex: 'q6_sex',
  afterWash: 'q_after_wash',
  pores: 'q_pores',
  flaking: 'q_flaking',
  tightOily: 'q_tight_oily',
  newProduct: 'q_new_product',
  noticed: 'q_noticed',
  goals: 'q3_goals',
  reactions: 'q4_reactions',
  avoid: 'q5_avoid',
  productsCount: 'q7_products_count',
  careTime: 'q8_care_time',
  cycle: 'q6_1_cycle',
  cycleEffects: 'q6_1_effects',
  safetyFlags: 'q9_safety_flags',
} as const;
