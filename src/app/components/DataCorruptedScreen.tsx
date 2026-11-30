import { useState } from 'react';
import { t } from '@/i18n';
import { Button, StateView } from '@/ui';
import styles from './PersistenceGate.module.css';

type Props = {
  onDownload: () => void;
  onReset: () => void;
};

// Figma 25 «Дані пошкоджені»: shown instead of the app when saved data could not be read.
// Nothing is erased silently: the user can download the raw data first, and reset needs a
// second, explicit confirmation.
export function DataCorruptedScreen({ onDownload, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <main className={styles.screen}>
      <StateView
        role="alert"
        icon="lock"
        tone="lavender"
        title={t('persistence.corruptedTitle')}
        text={t('persistence.corruptedText')}
        action={
          <div className={styles.actions}>
            <Button fullWidth variant="secondary" icon="down" onClick={onDownload}>
              {t('persistence.downloadRaw')}
            </Button>
            {confirming ? (
              <>
                <p>{t('persistence.resetConfirmText')}</p>
                <Button fullWidth variant="accent" icon="trash" onClick={onReset}>
                  {t('persistence.resetConfirm')}
                </Button>
                <Button fullWidth variant="secondary" onClick={() => setConfirming(false)}>
                  {t('persistence.resetCancel')}
                </Button>
              </>
            ) : (
              <Button fullWidth variant="text" onClick={() => setConfirming(true)}>
                {t('persistence.reset')}
              </Button>
            )}
          </div>
        }
      />
    </main>
  );
}
