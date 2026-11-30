import { t } from '@/i18n';
import type { SymptomKey } from '@/logic/journal';
import { Button, Card } from '@/ui';
import styles from './diary.module.css';

type Props = {
  symptoms: readonly SymptomKey[];
  onUpdate: () => void;
  onLater: () => void;
};

// "You marked ... several times. Update the profile?" A question, not a conclusion: it says
// nothing about the cause and changes nothing until the user confirms the new result.
export function SuggestionBanner({ symptoms, onUpdate, onLater }: Props) {
  const names = symptoms.map((key) => t(`journal.symptom.${key}`).toLowerCase()).join(', ');
  return (
    <Card title={t('journal.bannerUpdate')} tone="lavender" variant="dashed">
      <p className={styles.text}>{t('journal.bannerText', { symptoms: names })}</p>
      <p className={styles.text}>{t('journal.bannerHint')}</p>
      <Button fullWidth onClick={onUpdate}>
        {t('journal.bannerUpdate')}
      </Button>
      <Button fullWidth variant="secondary" onClick={onLater}>
        {t('journal.bannerLater')}
      </Button>
    </Card>
  );
}
