import { useId } from 'react';
import { t, type MessageKey } from '@/i18n';
import { getVisibleOptions, selectedOptionIds, otherTextKey } from '@/logic/test';
import { LIMITS, type TestAnswers } from '@/schemas';
import type { Question } from '@/types';
import { Chip, Field, Tag } from '@/ui';
import styles from './QuestionView.module.css';

type Props = {
  question: Question;
  answers: TestAnswers;
  onSelect: (optionId: string) => void;
  onOtherText: (optionId: string, text: string) => void;
  onText: (text: string) => void;
};

/** The topic plate over a question ("БАЗОВИЙ ТИП"); null for a question without a topic. */
function topicOf(questionId: string): string | null {
  const key = `test.topic.${questionId}` as MessageKey;
  const text = t(key);
  return text === key ? null : text;
}

// Draws any question from its data: nothing here depends on a particular question.
// Layout from Figma 03 and 04: the topic plate, the big title, the hint, numbered options.
export function QuestionView({ question, answers, onSelect, onOtherText, onText }: Props) {
  const answer = answers[question.id];
  const selected = selectedOptionIds(answer);
  const isMulti = question.type === 'multi';
  const kind = isMulti ? 'checkbox' : 'radio';
  const titleId = useId();
  const topic = topicOf(question.id);

  const hint = isMulti
    ? selected.length > 0
      ? `${t('test.hintMulti')} · ${t('test.selectedCount', { count: selected.length })}`
      : t('test.hintMulti')
    : t('test.hintSingle');

  // A labelled group instead of <fieldset>: legends do not take part in flex layout.
  return (
    <div className={styles.question} role="group" aria-labelledby={titleId}>
      {topic ? (
        <span className={styles.topic}>
          <Tag tone="eucalyptus" size="m">
            {topic}
          </Tag>
        </span>
      ) : null}
      <h1 id={titleId} className="display-l">
        {question.text ?? t('common.contentPending')}
      </h1>
      {question.description ? <p className={styles.description}>{question.description}</p> : null}
      <p className="visually-hidden">
        {question.required ? t('test.required') : t('test.optional')}
      </p>

      {question.type === 'text' ? (
        <Field
          label={question.text ?? t('common.contentPending')}
          hideLabel
          value={typeof answer === 'string' ? answer : ''}
          maxLength={LIMITS.shortText}
          onChange={onText}
        />
      ) : (
        <>
          <p className="caps" aria-live="polite">
            {hint}
          </p>
          <div className={styles.options}>
            {getVisibleOptions(question, answers).map((option, index) => {
              const isSelected = selected.includes(option.id);
              const text = answers[otherTextKey(question.id, option.id)];
              return (
                <div key={option.id} className={styles.option}>
                  <Chip
                    kind={kind}
                    name={question.id}
                    value={option.id}
                    number={index + 1}
                    label={option.label ?? t('common.contentPending')}
                    description={option.description ?? undefined}
                    selected={isSelected}
                    onChange={() => onSelect(option.id)}
                  />
                  {option.hasText && isSelected ? (
                    <Field
                      label={t('test.otherLabel')}
                      value={typeof text === 'string' ? text : ''}
                      maxLength={LIMITS.otherText}
                      onChange={(value) => onOtherText(option.id, value)}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
