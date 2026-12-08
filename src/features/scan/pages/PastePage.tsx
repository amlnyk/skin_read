import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { prepareComposition } from '@/logic/analyze';
import { LIMITS } from '@/schemas';
import { Button, Card, Field, Header } from '@/ui';
import { clearPasteDraft, getPasteDraft, setPasteDraft } from '../utils/pasteDraft';
import styles from '../styles/scan.module.css';

// Below this the photo is called unclear. A prompt to look closer, not a verdict.
const LOW_CONFIDENCE = 0.6;

// Figma 17 «Вставити склад»: a text field in a card, the count of components and «Перевірити».
// The text goes to the review screen. After a photo the same field holds what was read, and the
// rest of the reading (the photo, its confidence) is passed on with it.
export function PastePage() {
  const navigate = useNavigate();
  const { content } = useServices();
  const state = useLocation().state as Record<string, unknown> | null;
  const reading = state?.['source'] === 'photo' ? state : null;
  const confidence = reading?.['confidence'];
  const [text, setText] = useState(getPasteDraft);
  const update = (next: string) => {
    setText(next);
    setPasteDraft(next);
  };
  const count = useMemo(
    () => (text.trim() === '' ? 0 : prepareComposition(text, content.bundle).ingredients.length),
    [text, content],
  );

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: () => navigate('/scan'), label: t('scan.back') }}
        label={t('scan.pasteLabel2')}
      />
      <h1 className="display-l">{t(reading ? 'scan.photoCheckHeading' : 'scan.pasteHeading')}</h1>
      <p className={styles.text}>{t(reading ? 'scan.reviewFromPhoto' : 'scan.pasteHint2')}</p>
      {typeof confidence === 'number' && confidence < LOW_CONFIDENCE ? (
        <p role="status">{t('scan.reviewLowConfidence')}</p>
      ) : null}
      <Card title={t('scan.pasteCard2')} tone="ink">
        <Field
          label={t('scan.pasteLabel')}
          hideLabel
          rows={6}
          value={text}
          onChange={update}
          maxLength={LIMITS.inciRaw}
        />
      </Card>
      <div className={styles.row}>
        <span className="caps" aria-live="polite">
          {t('scan.pasteCount', { count })}
        </span>
        <Button
          variant="text"
          onClick={() => {
            update('');
            clearPasteDraft();
            // what is typed after clearing did not come from the photo
            if (reading) navigate('/scan/paste', { replace: true, state: null });
          }}
          disabled={text === ''}
        >
          {t('scan.pasteClear')}
        </Button>
      </div>
      <div className={styles.footer}>
        <Button
          fullWidth
          disabled={text.trim() === ''}
          onClick={() => navigate('/scan/review', { state: { ...reading, text } })}
        >
          {t('scan.check')}
        </Button>
      </div>
    </section>
  );
}
