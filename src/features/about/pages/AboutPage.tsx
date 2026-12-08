import { Card, Header } from '@/ui';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useBack } from '@/lib/useBack';
import { APP_VERSION, CONTENT_UPDATED_AT } from '@/content';
import { t } from '@/i18n';
import { useServices } from '@/lib/services';
import styles from '../styles/about.module.css';
import { summarizeContent } from '../utils/summarizeContent';

export function AboutPage() {
  const { content } = useServices();
  const summary = useMemo(() => summarizeContent(content.bundle), [content.bundle]);

  const goBack = useBack('/profile/settings');

  return (
    <section className={styles.page}>
      <Header back={{ onClick: goBack, label: t('common.back') }} />
      <h1 className={`display-l ${styles.title}`}>{t('about.title')}</h1>

      <Card title={t('about.whatTitle')} tone="lavender">
        <p>{t('about.whatText')}</p>
        <h3 className="caps">{t('about.forWhomTitle')}</h3>
        <p>{t('about.forWhomText')}</p>
      </Card>
      <Card title={t('about.independenceTitle')} tone="eucalyptus">
        <p>{t('about.independenceText')}</p>
      </Card>
      <Card title={t('about.limitsTitle')} tone="apricot">
        <ul className={styles.list}>
          <li>{t('about.limitNotMedical')}</li>
          <li>{t('about.limitOcr')}</li>
          <li>{t('about.limitConcentration')}</li>
          <li>{t('about.limitData')}</li>
        </ul>
      </Card>
      <Card title={t('about.sourcesTitle')} tone="ink">
        <p>{t('about.sourcesIntro')}</p>
        <details className={styles.details}>
          <summary className="caps">{t('about.sourcesMore')}</summary>
          {summary.sources.length === 0 ? (
            <p>{t('about.sourcesEmpty')}</p>
          ) : (
            <ul className={styles.list}>
              {summary.sources.map((source) => (
                <li key={source.name}>
                  {`${source.name}. ${t('about.sourceRecords', { count: source.count })}`}
                </li>
              ))}
            </ul>
          )}
          <h3 className="caps">{t('about.statusTitle')}</h3>
          <ul className={styles.list}>
            <li>{t('about.statusVerified', { count: summary.statuses.verified })}</li>
            <li>{t('about.statusDraft', { count: summary.statuses.draft })}</li>
            <li>{t('about.statusPlaceholder', { count: summary.statuses.placeholder })}</li>
          </ul>
          <p>{content.policy === 'public' ? t('about.policyPublic') : t('about.policyDemo')}</p>
          <h3 className="caps">{t('about.versionsTitle')}</h3>
          <ul className={styles.list}>
            <li>{t('about.appVersion', { version: APP_VERSION })}</li>
            <li>{t('about.contentVersion', { version: content.version })}</li>
            <li>
              {t('about.contentUpdated', {
                date: new Date(CONTENT_UPDATED_AT).toLocaleDateString('uk-UA'),
              })}
            </li>
          </ul>
        </details>
      </Card>

      <nav className={styles.links} aria-label={t('about.moreLabel')}>
        <Link to="/profile/privacy" className="button-link">
          {t('about.privacyLink')}
        </Link>
        <Link to="/profile/disclaimer" className="button-link">
          {t('about.disclaimerLink')}
        </Link>
      </nav>
    </section>
  );
}
