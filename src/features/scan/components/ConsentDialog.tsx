import { t, type MessageKey } from '@/i18n';
import { Button, Card, Header, Icon, type IconName } from '@/ui';
import styles from '../styles/scan.module.css';

type Props = {
  onAgree: () => void;
  onDecline: () => void;
};

const LINES: ReadonlyArray<{ icon: IconName; text: MessageKey }> = [
  { icon: 'cam', text: 'scan.consentPhoto' },
  { icon: 'lock', text: 'scan.consentStore' },
  { icon: 'profile', text: 'scan.consentProfile' },
];

// Figma 15 «Згода перед першим фото»: the separate consent before the first photo is sent.
// "No" leads to typing the composition, so the app stays fully usable without the AI.
export function ConsentDialog({ onAgree, onDecline }: Props) {
  return (
    <section className={styles.page} aria-labelledby="consent-title">
      <Header back={{ onClick: onDecline, label: t('scan.back') }} label={t('scan.consentLabel')} />
      <h1 id="consent-title" className="display-l">
        {t('scan.consentHeading')}
      </h1>
      <Card title={t('scan.consentCard')} tone="apricot">
        <ul className={styles.lines}>
          {LINES.map((line) => (
            <li key={line.text}>
              <Icon name={line.icon} />
              <span>{t(line.text)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <div className={styles.footer}>
        <Button fullWidth onClick={onAgree}>
          {t('scan.consentAgree')}
        </Button>
        <Button fullWidth variant="secondary" onClick={onDecline}>
          {t('scan.consentPaste')}
        </Button>
      </div>
    </section>
  );
}
