import { useState } from 'react';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { attachProduct, canAttach } from '@/logic/routine';
import { frequencySchema } from '@/schemas';
import { useAppStoreApi } from '@/store';
import type { Frequency, Product, Slot } from '@/types';
import { Button, Pill, Segmented, Sheet } from '@/ui';
import styles from '../styles/products.module.css';

type Props = {
  product: Product;
  /** The last check found personal warnings: say it before adding. */
  risky: boolean;
  onClose: () => void;
};

// "Add to the routine" from the product card: the time of day and how often.
export function AddToRoutine({ product, risky, onClose }: Props) {
  const { ids } = useServices();
  const store = useAppStoreApi();
  const [slot, setSlot] = useState<Slot>('am');
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [message, setMessage] = useState<'done' | 'cannot' | 'none' | null>(null);

  const add = () => {
    const { routine, actions } = store.getState();
    const target = routine.find((entry) => entry.slot === slot);
    if (!target) return setMessage('none');
    if (!canAttach(target, product)) return setMessage('cannot');
    actions.products.update(product.id, { slot, frequency });
    actions.routine.update(target.id, {
      steps: attachProduct(target, product, `user-${ids.next()}`, frequency).steps,
    });
    setMessage('done');
  };

  return (
    <Sheet
      title={t('scan.whereAdd')}
      titleStyle="accent"
      onClose={onClose}
      closeLabel={t('products.cancel')}
      footer={
        <Button fullWidth onClick={message === 'done' ? onClose : add}>
          {message === 'done' ? t('scan.routineDone') : t('scan.routineAdd')}
        </Button>
      }
    >
      <Segmented
        label={t('scan.routineSlot')}
        name="product-slot"
        value={slot}
        onChange={(value) => {
          setSlot(value);
          setMessage(null);
        }}
        options={[
          { value: 'am', label: t('products.slotAm') },
          { value: 'pm', label: t('products.slotPm') },
        ]}
      />
      <span className="caps" id="product-frequency">
        {t('scan.routineFrequency')}
      </span>
      <div className={styles.pills} role="radiogroup" aria-labelledby="product-frequency">
        {frequencySchema.options.map((value) => (
          <Pill
            key={value}
            kind="radio"
            name="product-frequency"
            value={value}
            label={t(`frequency.${value}`)}
            selected={frequency === value}
            onChange={() => setFrequency(value)}
          />
        ))}
      </div>
      {risky && message === null ? (
        <div role="alert">
          <strong>{t('scan.routineWarnTitle')}</strong>
          <p>{t('scan.routineWarnText')}</p>
        </div>
      ) : null}
      {message === 'done' ? <p role="status">{t('scan.routineAdded')}</p> : null}
      {message === 'cannot' ? <p role="status">{t('scan.routineCannot')}</p> : null}
      {message === 'none' ? <p role="status">{t('scan.routineNoProfile')}</p> : null}
    </Sheet>
  );
}
