import { t } from '@/i18n';
import type { ContentBundle, Product, RoutineStep } from '@/types';

// Texts of a routine step on the diary screens. Nothing is invented: without a content text the
// screen says «Інформація готується».

export function stepName(
  step: Pick<RoutineStep, 'category' | 'contentId'>,
  content: Pick<ContentBundle, 'routineSteps'>,
): string {
  const info = step.contentId
    ? content.routineSteps.find((item) => item.id === step.contentId)
    : undefined;
  return info?.title ?? t(`category.${step.category}`);
}

export function purposeText(
  purposeId: string | null,
  content: Pick<ContentBundle, 'routineSteps'>,
): string | null {
  const info = purposeId ? content.routineSteps.find((item) => item.id === purposeId) : undefined;
  return info?.purpose ?? null;
}

export function productOf(step: RoutineStep, products: readonly Product[]): Product | null {
  return step.productId ? (products.find((item) => item.id === step.productId) ?? null) : null;
}

/** What a kind of step is for, when the step has no record of its own. */
export function categoryPurpose(
  category: string,
  content: Pick<ContentBundle, 'productCategories'>,
): string | null {
  return content.productCategories.find((item) => item.category === category)?.description ?? null;
}
