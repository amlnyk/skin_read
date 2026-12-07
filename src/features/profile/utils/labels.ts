import { t } from '@/i18n';
import { skinTypeName } from '@/logic/profile';
import type { BaseType, ContentBundle, Question } from '@/types';

/**
 * The text of an answer option as the questionnaire shows it. The wording belongs to the
 * content (questionnaire.json), so the profile screens reuse it instead of writing their own.
 */
export function optionLabel(
  questions: readonly Question[],
  questionId: string,
  optionId: string,
): string {
  const label = questions
    .find((question) => question.id === questionId)
    ?.options.find((option) => option.id === optionId)?.label;
  return label ?? t('common.contentPending');
}

export function optionLabels(
  questions: readonly Question[],
  questionId: string,
  optionIds: readonly string[],
): string[] {
  return optionIds.map((id) => optionLabel(questions, questionId, id));
}

/**
 * The name of the type for the screen. An undefined type has no content record: its name is a
 * service label ("Не визначено"), any other missing name says "Інформація готується".
 */
export function typeLabel(content: Pick<ContentBundle, 'skinTypes'>, baseType: BaseType): string {
  if (baseType === 'unsure') return t('profile.typeUnsureName');
  return skinTypeName(content, baseType) ?? t('common.contentPending');
}
