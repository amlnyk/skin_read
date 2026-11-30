import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { useAppStore, useAppStoreApi } from '@/store';
import { Button, Header } from '@/ui';
import { formatDate } from '../utils/format';
import styles from '../styles/settings.module.css';

// What the user has allowed. Nothing is switched on by default. The photo reader itself comes
// later; here the consent can already be seen and taken back.
export function ConsentsPage() {
  const navigate = useNavigate();
  const store = useAppStoreApi();
  const photo = useAppStore((state) => state.settings.consents.photoToAi);

  const revoke = () => {
    store.getState().actions.settings.update({
      consents: { photoToAi: { granted: false, at: null } },
    });
  };

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: () => navigate('/profile/settings'), label: t('settings.back') }}
        label={t('settings.label')}
      />
      <h1 className="display-l">{t('settings.consentsTitle')}</h1>
      <p>{t('settings.consentsIntro')}</p>

      <div className={styles.card}>
        <h2>{t('settings.photoTitle')}</h2>
        {photo.granted ? (
          <>
            <p>
              {photo.at
                ? t('settings.photoGranted', { date: formatDate(photo.at) })
                : t('settings.photoGrantedNoDate')}
            </p>
            <Button variant="secondary" fullWidth onClick={revoke}>
              {t('settings.photoRevoke')}
            </Button>
          </>
        ) : (
          <p>{t('settings.photoNotGranted')}</p>
        )}
        <p className={styles.hint}>{t('settings.photoExplain')}</p>
      </div>
    </section>
  );
}
