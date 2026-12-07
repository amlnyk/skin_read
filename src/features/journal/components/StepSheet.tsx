import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { setScanTarget } from '@/lib/scanTarget';
import type { ProfileAnalysis } from '@/logic/profile';
import { explainStep } from '@/logic/routine';
import { frequencySchema } from '@/schemas';
import type { ContentBundle, Product, RoutineStep, Slot } from '@/types';
import { Button, Icon, Pill, Sheet } from '@/ui';
import { productOf, categoryPurpose, purposeText, stepName } from '../utils/stepText';
import styles from './diary.module.css';

type Props = {
  step: RoutineStep;
  slot: Slot;
  number: number;
  analysis: ProfileAnalysis;
  bundle: ContentBundle;
  products: readonly Product[];
  /** Ids of products whose check found personal warnings. */
  risky: readonly string[];
  onProduct: (productId: string | null) => void;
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
  risky,
  onProduct,
  onFrequency,
  onClose,
}: Props) {
  const navigate = useNavigate();
  const purpose =
    purposeText(explainStep(step, slot, analysis, bundle).purposeId, bundle) ??
    categoryPurpose(step.category, bundle);
  const product = productOf(step, products);
  // the person's own products of this kind (and the ones with no kind chosen)
  const choices = products.filter(
    (entry) => entry.category === step.category || entry.category === 'other',
  );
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
        {choices.length === 0 ? (
          <p className={styles.product}>{product ? product.name : t('diary.noProduct')}</p>
        ) : (
          <div role="radiogroup" aria-label={t('diary.yourProduct')} className={styles.choices}>
            {choices.map((entry) => {
              const selected = entry.id === product?.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={selected ? `${styles.choice} ${styles.chosen}` : styles.choice}
                  onClick={() => onProduct(entry.id)}
                >
                  <span>{entry.name}</span>
                  {selected ? <Icon name="check" size={18} /> : null}
                </button>
              );
            })}
          </div>
        )}
        {product && risky.includes(product.id) ? (
          <p role="alert">{t('scan.routineWarnTitle')}</p>
        ) : null}
        <Button
          fullWidth
          icon="scan"
          variant={product ? 'secondary' : 'primary'}
          onClick={() => {
            setScanTarget({
              slot,
              category: step.category,
              name: stepName(step, bundle),
              stepId: step.id,
            });
            navigate('/scan');
          }}
        >
          {product ? t('diary.scanOther') : t('diary.scanProduct')}
        </Button>
        {product ? (
          <Button fullWidth variant="text" onClick={() => onProduct(null)}>
            {t('diary.removeProduct')}
          </Button>
        ) : null}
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
