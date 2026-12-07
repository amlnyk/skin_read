import { t } from '@/i18n';
import type { ContentBundle, Product, Routine } from '@/types';
import { StepRow, Tag } from '@/ui';
import { productOf, stepName } from '../utils/stepText';
import styles from './diary.module.css';

type Props = {
  routine: Routine;
  doneIds: readonly string[];
  bundle: ContentBundle;
  products: readonly Product[];
  /** Without it the list is read-only (a past day that is not being changed). */
  onToggle?: (stepId: string, done: boolean) => void;
  onOpen?: (stepId: string) => void;
};

// The steps of one routine as rows with check boxes (Figma "Рядок кроку").
export function DaySteps({ routine, doneIds, bundle, products, onToggle, onOpen }: Props) {
  return (
    <ul className={styles.steps}>
      {routine.steps.map((step) => {
        const name = stepName(step, bundle);
        const product = productOf(step, products);
        const needsChoice = !product && step.status === 'to_choose';
        return (
          <li key={step.id}>
            <StepRow
              name={name}
              detail={product ? product.name : t('diary.productMissing')}
              done={doneIds.includes(step.id)}
              onToggle={onToggle ? (done) => onToggle(step.id, done) : undefined}
              onOpen={onOpen ? () => onOpen(step.id) : undefined}
              openLabel={t('diary.openStep', { name })}
              stateLabel={doneIds.includes(step.id) ? t('diary.dayDone') : t('diary.dayNotDone')}
              tag={
                needsChoice && onOpen ? <Tag tone="apricot">{t('diary.toChoose')}</Tag> : undefined
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
