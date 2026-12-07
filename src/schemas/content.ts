import { z } from 'zod';
import { LIMITS, contentMetaShape, idSchema } from './common';
import {
  avoidPrefSchema,
  baseTypeSchema,
  conditionSchema,
  frequencySchema,
  goalSchema,
  observationKindSchema,
  productCategorySchema,
  reactionGroupSchema,
  slotSchema,
} from './enums';

// Text fields are nullable on purpose: when the cosmetologist's material is missing the field
// is null and reviewStatus is 'placeholder'. The UI then shows "Інформація готується".
const text = z.string().max(LIMITS.longText).nullable();

// ---- Ingredients and groups ----
export const ingredientSchema = z.object({
  ...contentMetaShape,
  inci: z.string().min(1).max(LIMITS.shortText),
  nameUk: text,
  aliases: z.array(z.string().min(1).max(LIMITS.shortText)),
  groups: z.array(idSchema),
  category: text,
  purpose: text,
  properties: z.array(z.string().max(LIMITS.shortText)),
  cautions: z.array(z.object({ conditions: z.array(conditionSchema), text })),
  usage: text,
  knownInteractions: z.array(idSchema),
  supports: z.array(z.string().max(LIMITS.shortText)),
  // Plain words for ordinary people, shown when a component of a scanned product is tapped:
  // "what is it" and "what to keep in mind". "What is it for" is `purpose`. Written by the
  // cosmetologist (decision 2026-11-26); missing means "being prepared".
  plainWhat: text.optional(),
  plainCaution: text.optional(),
});
export type Ingredient = z.infer<typeof ingredientSchema>;

export const ingredientGroupSchema = z.object({
  ...contentMetaShape,
  nameUk: text,
  description: text,
  // name patterns for the 'group_pattern' match type
  patterns: z.array(z.string().min(1).max(LIMITS.shortText)),
  // true: the group counts as an "active" one (duplicates and many actives in a slot are
  // looked for only among these). Not set: the cosmetologist has not decided yet.
  active: z.boolean().optional(),
});
export type IngredientGroup = z.infer<typeof ingredientGroupSchema>;

// ---- Compatibility ----
const compatRefSchema = z.object({
  kind: z.enum(['ingredient', 'group']),
  id: idSchema,
});
export type CompatRef = z.infer<typeof compatRefSchema>;

export const compatibilityRuleSchema = z.object({
  ...contentMetaShape,
  a: compatRefSchema,
  b: compatRefSchema,
  level: z.enum(['caution', 'info']),
  escalateWhen: z
    .object({
      conditions: z.array(conditionSchema),
      reactions: z.array(reactionGroupSchema),
    })
    .optional(),
  sameSlotOnly: z.boolean(),
  explanation: text,
  timingAdvice: text,
  priority: z.number().int(),
});
export type CompatibilityRule = z.infer<typeof compatibilityRuleSchema>;

// ---- Recommendations, skin types, conditions ----
export const skinRecommendationSchema = z.object({
  ...contentMetaShape,
  target: z.object({
    baseTypes: z.array(baseTypeSchema),
    conditions: z.array(conditionSchema),
  }),
  title: text,
  text,
  // short chip labels taken from the text: what to look for in the composition. A label tied
  // to a reaction group is hidden for people who reported a reaction to that group.
  lookFor: z
    .array(
      z.object({
        label: z.string().min(1).max(LIMITS.shortText),
        reactionGroup: reactionGroupSchema.nullable(),
      }),
    )
    .default([]),
  // short chip labels taken from the text: what to avoid for now
  avoid: z.array(z.string().min(1).max(LIMITS.shortText)).default([]),
});
export type SkinRecommendation = z.infer<typeof skinRecommendationSchema>;

export const skinTypeInfoSchema = z.object({
  ...contentMetaShape,
  baseType: baseTypeSchema.nullable(),
  nameUk: text,
  description: text,
});
export type SkinTypeInfo = z.infer<typeof skinTypeInfoSchema>;

export const conditionInfoSchema = z.object({
  ...contentMetaShape,
  condition: conditionSchema.nullable(),
  nameUk: text,
  description: text,
});
export type ConditionInfo = z.infer<typeof conditionInfoSchema>;

export const productCategoryInfoSchema = z.object({
  ...contentMetaShape,
  category: productCategorySchema.nullable(),
  nameUk: text,
  description: text,
});
export type ProductCategoryInfo = z.infer<typeof productCategoryInfoSchema>;

export const safetyMessageSchema = z.object({
  ...contentMetaShape,
  level: z.enum(['emergency', 'see_doctor', 'note']),
  text,
});
export type SafetyMessage = z.infer<typeof safetyMessageSchema>;

// ---- Questionnaire (the whole test is driven by this data) ----
// shown only when the answer to `questionId` contains any of `anyOf` and none of `noneOf`
// (a skipped answer passes `noneOf`)
const showIfSchema = z
  .object({
    questionId: idSchema,
    anyOf: z.array(idSchema).min(1).optional(),
    noneOf: z.array(idSchema).min(1).optional(),
  })
  .refine((rule) => rule.anyOf !== undefined || rule.noneOf !== undefined, {
    message: 'showIf needs anyOf or noneOf',
  });

export const questionOptionSchema = z.object({
  id: idSchema,
  label: text,
  description: text,
  // choosing an exclusive option clears all others (and the other way round)
  exclusive: z.boolean(),
  // not in the cosmetologist's questionnaire, added as a recommendation from the spec
  proposed: z.boolean(),
  // the option has a free text field ("Other")
  hasText: z.boolean(),
  // an option can be hidden by an earlier answer (for example no anti-age goal under 18)
  showIf: showIfSchema.nullable().default(null),
});
export type QuestionOption = z.infer<typeof questionOptionSchema>;

export const questionSchema = z.object({
  ...contentMetaShape,
  type: z.enum(['single', 'multi', 'text']),
  text,
  description: text,
  required: z.boolean(),
  options: z.array(questionOptionSchema),
  // null = always shown
  showIf: showIfSchema.nullable(),
});
export type Question = z.infer<typeof questionSchema>;

// ---- Routine steps ----
// "base" records explain the base steps (cleanser, moisturizer, sunscreen): what the step is for
// and which components to look for. "optional" records are candidates for the optional step of
// the evening (or the morning); with no verified candidate the routine has no optional step.
export const routineStepInfoSchema = z.object({
  ...contentMetaShape,
  kind: z.enum(['base', 'optional']),
  category: productCategorySchema,
  // where an optional step may stand; base records leave it empty
  slots: z.array(slotSchema),
  // the name of an optional step; base steps are named by their category
  title: text,
  purpose: text,
  // how often an optional step is used; null while the cosmetologist has not given it
  frequency: frequencySchema.nullable(),
  // ids of ingredient groups to look for (a reference, checked by the content audit)
  lookFor: z.array(idSchema),
  // optional steps only: the goals that bring the step
  goals: z.array(goalSchema),
  // the reaction groups and preferences the step goes against
  reactionGroups: z.array(reactionGroupSchema),
  avoidTags: z.array(avoidPrefSchema),
  antiAging: z.boolean(),
});
export type RoutineStepInfo = z.infer<typeof routineStepInfoSchema>;

// ---- Observation templates (the analysis of the whole routine, stage 9) ----
// The analysis gives ids and keys only; the words come from here. `text` says what was found
// ("there is no sunscreen in the morning routine"), `why` says why it matters. Both may hold
// {placeholders} (see logic/routine fillTemplate). A missing text is null: the screen then
// says "Інформація готується" and nothing is invented.
export const observationTemplateSchema = z.object({
  ...contentMetaShape,
  kind: observationKindSchema,
  text,
  why: text,
});
export type ObservationTemplate = z.infer<typeof observationTemplateSchema>;

// ---- Single-record content ----
export const disclaimerSchema = z.object({
  ...contentMetaShape,
  text: z.string().min(1).max(LIMITS.longText),
});
export type Disclaimer = z.infer<typeof disclaimerSchema>;

// ---- Groups of the "look for" / "avoid" labels, by what the components do ----
export const chipCategorySchema = z.object({
  ...contentMetaShape,
  list: z.enum(['look_for', 'avoid']),
  title: z.string().min(1).max(LIMITS.name),
  labels: z.array(z.string().min(1).max(LIMITS.name)),
});

// ---- Containers and the loaded bundle ----
export const contentBundleSchema = z.object({
  questionnaire: z.array(questionSchema),
  skinTypes: z.array(skinTypeInfoSchema),
  conditions: z.array(conditionInfoSchema),
  recommendations: z.array(skinRecommendationSchema),
  ingredientGroups: z.array(ingredientGroupSchema),
  ingredients: z.array(ingredientSchema),
  compatRules: z.array(compatibilityRuleSchema),
  safetyMessages: z.array(safetyMessageSchema),
  productCategories: z.array(productCategoryInfoSchema),
  routineSteps: z.array(routineStepInfoSchema),
  observationTemplates: z.array(observationTemplateSchema),
  chipCategories: z.array(chipCategorySchema),
});
export type ContentBundle = z.infer<typeof contentBundleSchema>;
