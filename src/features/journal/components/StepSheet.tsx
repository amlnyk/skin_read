import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { setScanTarget } from '@/lib/scanTarget';
import type { ProfileAnalysis } from '@/logic/profile';
import { explainStep } from '@/logic/routine';
import { frequencySchema } from '@/schemas';
import type { ContentBundle, Product, RoutineStep, Slot } from '@/types';
import { Button, Pill, Sheet } from '@/ui';
import { productOf, purposeText, stepName } from '../utils/stepText';
import styles from './diary.module.css';

type Props = {
  step: RoutineStep;
  slot: Slot;
  number: number;
  analysis: ProfileAnalysis;
  bundle: ContentBundle;
  products: readonly Product[];
  onFrequency: (frequency: RoutineStep['frequency']) => void;
  onClose: () => void;
};

// Figma 13 «Крок рутини · шторка»: what the step is for (from the content), the product of the
// step or the way to the scanner, and how often. A tap on a row of «Сьогодні» opens it.
export function StepSheet({
  step,
  slot,
  number,
  analysis,
  bundle,
  products,
  onFrequency,
  onClose,
}: Props) {
  const navigate = useNavigate();
  const purpose = purposeText(explainStep(step, slot, analysis, bundle).purposeId, bundle);
  const product = productOf(step, products);
  const slotName = slot === 'am' ? t('diary.morning') : t('diary.evening');

  return (
    <Sheet
      title={stepName(step, bundle)}
      eyebrow={t('diary.stepEyebrow', { slot: slotName, number })}
      onClose={onClose}
      closeLabel={t('diary.close')}
    >
      <div className={styles.box}>
        <span className="caps">{t('diary.whatStep')}</span>
        {purpose ? (
          <p className={styles.text}>{purpose}</p>
        ) : (
          <>
            <p className={styles.pending}>{t('common.contentPending')}</p>
            <span className={styles.skeleton} aria-hidden="true" />
            <span className={`${styles.skeleton} ${styles.short}`} aria-hidden="true" />
          </>
        )}
      </div>

      <div className={`${styles.box} ${styles.dashed}`}>
        <span className="caps">{t('diary.yourProduct')}</span>
        <p className={styles.product}>{product ? product.name : t('diary.noProduct')}</p>
        {product ? null : (
          <Button
            fullWidth
            icon="scan"
            onClick={() => {
              setScanTarget({ slot, category: step.category, name: stepName(step, bundle) });
              navigate('/scan');
            }}
          >
            {t('diary.scanProduct')}
          </Button>
        )}
      </div>

      <span className="caps" id="step-frequency">
        {t('diary.howOften')}
      </span>
      <div className={styles.pills} role="radiogroup" aria-labelledby="step-frequency">
        {frequencySchema.options.map((frequency) => (
          <Pill
            key={frequency}
            kind="radio"
            name="step-frequency"
            value={frequency}
            label={t(`frequency.${frequency}`)}
            selected={step.frequency === frequency}
            onChange={() => onFrequency(frequency)}
          />
        ))}
      </div>
    </Sheet>
  );
}
