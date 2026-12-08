import { Link } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { disclaimer } from '@/content';
import { t } from '@/i18n';
import { Header, MedicalDisclaimer } from '@/ui';
import styles from '../styles/about.module.css';

export function DisclaimerPage() {
  const goBack = useBack('/profile/settings');

  return (
    <section className={styles.page}>
      <Header back={{ onClick: goBack, label: t('common.back') }} />
      <h1 className={`display-l ${styles.title}`}>{t('disclaimerPage.title')}</h1>
      <MedicalDisclaimer text={disclaimer.text} />
      <p>{t('disclaimerPage.where')}</p>
      <nav className={styles.links} aria-label={t('about.moreLabel')}>
        <Link to="/profile/about" className="button-link">
          {t('disclaimerPage.aboutLink')}
        </Link>
      </nav>
    </section>
  );
}
