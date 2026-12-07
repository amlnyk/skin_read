import { Link } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import { MedicalDisclaimer } from '@/ui';
import styles from '../styles/about.module.css';

export function DisclaimerPage() {
  const goBack = useBack('/profile/settings');

  return (
    <section className={styles.page}>
      <Link
        to="/profile/settings"
        className={styles.back}
        onClick={(event) => {
          event.preventDefault();
          goBack();
        }}
      >
        {t('disclaimerPage.back')}
      </Link>
      <h1 className="display-l">{t('disclaimerPage.title')}</h1>
      <MedicalDisclaimer text={disclaimer.text} />
      <p>{t('disclaimerPage.where')}</p>
      <nav className={styles.links} aria-label={t('about.moreLabel')}>
        <Link to="/profile/about">{t('disclaimerPage.aboutLink')}</Link>
      </nav>
    </section>
  );
}
