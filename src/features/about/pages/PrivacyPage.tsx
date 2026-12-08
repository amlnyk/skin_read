import { Card, Header } from '@/ui';
import { Link } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { t } from '@/i18n';
import styles from '../styles/about.module.css';

export function PrivacyPage() {
  const goBack = useBack('/profile/settings');

  return (
    <section className={styles.page}>
      <Header back={{ onClick: goBack, label: t('common.back') }} />
      <h1 className={`display-l ${styles.title}`}>{t('privacy.title')}</h1>
      <p>{t('privacy.intro')}</p>

      <Card title={t('privacy.whichTitle')} tone="lavender">
        <ul className={styles.list}>
          <li>{t('privacy.which1')}</li>
          <li>{t('privacy.which2')}</li>
          <li>{t('privacy.which3')}</li>
          <li>{t('privacy.which4')}</li>
          <li>{t('privacy.which5')}</li>
        </ul>
      </Card>
      <Card title={t('privacy.whereTitle')} tone="eucalyptus">
        <p>{t('privacy.whereText')}</p>
        <p>{t('privacy.offlineText')}</p>
      </Card>
      <Card title={t('privacy.serverTitle')} tone="apricot">
        <p>{t('privacy.serverText')}</p>
        <p>{t('privacy.serverNever')}</p>
        <p>{t('privacy.serverLimit')}</p>
        <p>{t('privacy.consentText')}</p>
      </Card>
      <Card title={t('privacy.photoTitle')} tone="ink">
        <p>{t('privacy.photoText')}</p>
        <h3 className="caps">{t('privacy.noTitle')}</h3>
        <p>{t('privacy.noText')}</p>
      </Card>

      <nav className={styles.links} aria-label={t('privacy.manageTitle')}>
        <Link to="/profile/settings/data" className="button-link">
          {t('privacy.manageData')}
        </Link>
        <Link to="/profile/settings/consents" className="button-link">
          {t('privacy.manageConsents')}
        </Link>
      </nav>
    </section>
  );
}
