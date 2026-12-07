import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import { prepareComposition } from '@/logic/analyze';
import { LIMITS } from '@/schemas';
import { Button, Card, Field, Header } from '@/ui';
import { clearPasteDraft, getPasteDraft, setPasteDraft } from '../utils/pasteDraft';
import styles from '../styles/scan.module.css';

// Figma 17 «Вставити склад»: a text field in a card, the count of components and «Перевірити».
// The text goes to the review screen.
export function PastePage() {
  const navigate = useNavigate();
  const { content } = useServices();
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
      <h1 className="display-l">{t('scan.pasteHeading')}</h1>
      <p className={styles.text}>{t('scan.pasteHint2')}</p>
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
          onClick={() => navigate('/scan/review', { state: { text } })}
        >
          {t('scan.check')}
        </Button>
      </div>
    </section>
  );
}
