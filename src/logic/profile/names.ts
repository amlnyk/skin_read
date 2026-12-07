import type { BaseType, ContentBundle } from '@/types';

// The type and the states are derived, not chosen from a list, so their names come from the
// content records (skin-types.json, conditions.json), not from questionnaire options.
// null = the content has no name yet: the screen says "Інформація готується".

export function skinTypeName(
  content: Pick<ContentBundle, 'skinTypes'>,
  baseType: BaseType,
): string | null {
  const name = content.skinTypes.find((item) => item.baseType === baseType)?.nameUk;
  return name ?? null;
}

export function conditionName(
  content: Pick<ContentBundle, 'conditions'>,
  condition: string,
): string | null {
  const name = content.conditions.find((item) => item.condition === condition)?.nameUk;
  return name ?? null;
}

/** "Sensitive" and "reactive" share one name on the screen: show it once. */
export function shownConditions<T extends string>(conditions: readonly T[]): T[] {
  return conditions.filter(
    (condition) => !(condition === 'reactive' && conditions.some((item) => item === 'sensitive')),
  );
}
